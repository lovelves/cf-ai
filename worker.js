// 模型映射配置 - 将 OpenAI 风格的模型名映射到 Cloudflare Workers AI 模型
const MODEL_MAPPING = {
  // Llama 系列
  'llama-3.3-70b': '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  'llama-3.1-8b': '@cf/meta/llama-3.1-8b-instruct',
  'llama-3.1-70b': '@cf/meta/llama-3.1-70b-instruct',
  'llama-3-8b': '@cf/meta/llama-3-8b-instruct',
  
  // Qwen 系列
  'qwen-3-30b': '@cf/qwen/qwen3-30b-a3b-fp8',
  'qwen-2.5-coder-32b': '@cf/qwen/qwen2.5-coder-32b-instruct',
  'qwq-32b': '@cf/qwen/qwq-32b',
  
  // DeepSeek 系列
  'deepseek-r1-qwen-32b': '@cf/deepseek/deepseek-r1-distill-qwen-32b',
  
  // Mistral 系列
  'mistral-small-3.1': '@cf/mistralai/mistral-small-3.1-24b-instruct',
  'mistral-7b': '@cf/mistralai/mistral-7b-instruct-v0.2-lora',
  
  // Gemma 系列
  'gemma-3-12b': '@cf/google/gemma-3-12b-it',
  'gemma-2-9b': '@cf/google/gemma-2-9b-it',
  
  // OpenAI 系列
  'gpt-oss-120b': '@cf/openai/gpt-oss-120b',
  'gpt-oss-20b': '@cf/openai/gpt-oss-20b',
  
  // 其他模型
  'llama-guard-3-8b': '@cf/meta/llama-guard-3-8b',
  
  // 默认模型别名
  'gpt-3.5-turbo': '@cf/meta/llama-3.1-8b-instruct',
  'gpt-4': '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  'gpt-4-turbo': '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
};

// 使用 Responses API 的模型（不是 Chat Completions API）
const RESPONSES_API_MODELS = [
  '@cf/openai/gpt-oss-120b',
  '@cf/openai/gpt-oss-20b',
];

// 获取可用模型列表
const AVAILABLE_MODELS = [
  { id: 'llama-3.3-70b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'llama-3.1-8b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'llama-3.1-70b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'llama-3-8b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'qwen-3-30b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'qwen-2.5-coder-32b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'qwq-32b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'deepseek-r1-qwen-32b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'mistral-small-3.1', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'mistral-7b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'gemma-3-12b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'gemma-2-9b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'llama-guard-3-8b', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'gpt-oss-120b', object: 'model', created: 1677610602, owned_by: 'openai' },
  { id: 'gpt-oss-20b', object: 'model', created: 1677610602, owned_by: 'openai' },
  { id: 'gpt-3.5-turbo', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'gpt-4', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
  { id: 'gpt-4-turbo', object: 'model', created: 1677610602, owned_by: 'cloudflare' },
];

export default {
  async fetch(request, env) {
    // CORS 预检请求处理
    if (request.method === 'OPTIONS') {
      return this.handleCORS();
    }

    // 检查 Authorization 请求头中的 Bearer Token
    const apiKey = this.getApiKeyFromAuthorization(request);
    const expectedKey = env.API_KEY || "zhiyuan";
    if (!apiKey || apiKey !== expectedKey) {
      return this.errorResponse('Unauthorized', 401);
    }

    const url = new URL(request.url);
    
    // 处理模型列表请求
    if (request.method === 'GET' && url.pathname.endsWith('/v1/models')) {
      return this.handleModelsRequest();
    }

    // 处理聊天补全请求
    if (request.method === 'POST' && url.pathname.endsWith('/v1/chat/completions')) {
      return this.handleChatCompletions(request, env);
    }

    return this.errorResponse('Not Found', 404);
  },

  // 从请求头中提取 API 密钥
  getApiKeyFromAuthorization(request) {
    const authorizationHeader = request.headers.get('Authorization');
    if (authorizationHeader && authorizationHeader.startsWith('Bearer ')) {
      return authorizationHeader.slice(7);
    }
    return null;
  },

  // 处理 CORS
  handleCORS() {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
      },
    });
  },

  // 处理模型列表请求
  handleModelsRequest() {
    return new Response(JSON.stringify({
      object: 'list',
      data: AVAILABLE_MODELS,
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },

  // 处理聊天补全请求
  async handleChatCompletions(request, env) {
    try {
      const requestData = await request.json();
      const { 
        model, 
        messages, 
        stream = false,
        temperature,
        max_tokens,
        top_p,
        frequency_penalty,
        presence_penalty,
      } = requestData;

      // 验证必需参数
      if (!model || !messages || !Array.isArray(messages)) {
        return this.errorResponse('Invalid request: model and messages are required', 400);
      }

      // 标准化 messages 格式（处理多模态 content）
      let normalizedMessages;
      try {
        normalizedMessages = messages.map((msg) => {
          if (!msg || !msg.content) return msg;
          
          // 如果 content 是数组（多模态格式），提取文本部分
          if (Array.isArray(msg.content)) {
            const textParts = [];
            
            for (const part of msg.content) {
              if (!part) continue;
              
              if (typeof part === 'string') {
                textParts.push(part);
              } else if (typeof part === 'object') {
                if (part.type === 'text' && part.text) {
                  textParts.push(part.text);
                } else if (part.content) {
                  textParts.push(part.content);
                } else if (part.text) {
                  textParts.push(part.text);
                }
              }
            }
            
            return {
              ...msg,
              content: textParts.join('\n') || ''
            };
          }
          
          return msg;
        });
      } catch (normError) {
        console.error('Error normalizing messages:', normError);
        return this.errorResponse(
          `Error normalizing messages: ${normError.message}`,
          400
        );
      }

      // 获取对应的 Cloudflare 模型
      const cfModel = MODEL_MAPPING[model] || MODEL_MAPPING['gpt-3.5-turbo'];
      
      // 检查是否是 Responses API 模型
      if (RESPONSES_API_MODELS.includes(cfModel)) {
        return this.handleResponsesAPI(cfModel, normalizedMessages, stream, requestData, env);
      }
      
      const created = Math.floor(Date.now() / 1000);
      const uuid = crypto.randomUUID();

      // 构建 AI 请求参数
      const aiParams = {
        messages: normalizedMessages,
        stream,
      };

      // 添加可选参数
      if (max_tokens) aiParams.max_tokens = max_tokens;
      if (temperature !== undefined) aiParams.temperature = temperature;
      if (top_p !== undefined) aiParams.top_p = top_p;
      if (frequency_penalty !== undefined) aiParams.frequency_penalty = frequency_penalty;
      if (presence_penalty !== undefined) aiParams.presence_penalty = presence_penalty;

      // 调用 Cloudflare Workers AI
      const aiResponse = await env.AI.run(cfModel, aiParams);

      if (stream) {
        return this.handleStreamResponse(aiResponse, model, uuid, created);
      } else {
        return this.handleJsonResponse(aiResponse, model, uuid, created);
      }
    } catch (error) {
      console.error('Error processing chat completions:', error);
      return this.errorResponse(
        `Internal server error: ${error.message}`, 
        500
      );
    }
  },

  // 处理 Responses API 格式的请求
  async handleResponsesAPI(cfModel, messages, stream, requestData, env) {
    try {
      const aiParams = {
        input: messages
      };

      if (requestData.reasoning) {
        aiParams.reasoning = requestData.reasoning;
      }

      const aiResponse = await env.AI.run(cfModel, aiParams);

      const created = Math.floor(Date.now() / 1000);
      const uuid = crypto.randomUUID();
      const model = Object.keys(MODEL_MAPPING).find(key => MODEL_MAPPING[key] === cfModel) || cfModel;

      if (stream) {
        return this.handleResponsesStreamResponse(aiResponse, model, uuid, created);
      } else {
        return this.handleResponsesJsonResponse(aiResponse, model, uuid, created);
      }
    } catch (error) {
      console.error('Error processing Responses API:', error);
      console.error('Error stack:', error.stack);
      console.error('Error details:', JSON.stringify(error));
      
      // 返回更详细的错误信息
      return this.errorResponse(
        `Error with Responses API: ${error.message || error}. Messages: ${JSON.stringify(messages).substring(0, 100)}`,
        500
      );
    }
  },

  // 处理流式响应
  handleStreamResponse(stream, model, uuid, created) {
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const reader = stream.getReader();
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const processStream = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            await writer.write(encoder.encode('data: [DONE]\n\n'));
            await writer.close();
            break;
          }

          const text = decoder.decode(value, { stream: true });
          const lines = text.split('\n').filter(line => line.trim());

          for (const line of lines) {
            // 跳过已经是 [DONE] 的行
            if (line.includes('[DONE]')) continue;

            try {
              // 尝试解析 JSON
              const cleanLine = line.replace(/^data:\s*/, '');
              if (!cleanLine) continue;

              const json = JSON.parse(cleanLine);
              
              // 提取响应内容
              const content = json.response || json.content || '';
              if (!content) continue;

              // 格式化为 OpenAI 格式
              const chunk = {
                id: uuid,
                object: 'chat.completion.chunk',
                created,
                model,
                choices: [{
                  index: 0,
                  delta: { content },
                  finish_reason: null,
                }],
              };

              await writer.write(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
            } catch (e) {
              // 如果不是 JSON，可能是纯文本响应
              if (line.trim()) {
                const chunk = {
                  id: uuid,
                  object: 'chat.completion.chunk',
                  created,
                  model,
                  choices: [{
                    index: 0,
                    delta: { content: line },
                    finish_reason: null,
                  }],
                };
                await writer.write(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
              }
            }
          }
        }
      } catch (err) {
        console.error('Stream processing error:', err);
        try {
          await writer.abort(err);
        } catch (abortErr) {
          console.error('Error aborting writer:', abortErr);
        }
      }
    };

    processStream();

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },

  // 处理 Responses API 的非流式 JSON 响应
  handleResponsesJsonResponse(aiResponse, model, uuid, created) {
    let content = '';
    
    try {
      if (typeof aiResponse === 'string') {
        content = aiResponse;
      } else if (aiResponse && aiResponse.output && Array.isArray(aiResponse.output)) {
        const messageOutput = aiResponse.output.find(item => 
          item && item.type === 'message' && item.role === 'assistant'
        );
        
        if (messageOutput && messageOutput.content && Array.isArray(messageOutput.content)) {
          const textContents = [];
          for (const c of messageOutput.content) {
            if (c && c.type === 'output_text') {
              textContents.push(c.text || '');
            }
          }
          content = textContents.join('\n');
        }
      } else if (Array.isArray(aiResponse)) {
      // 如果是数组（messages 格式），提取最后一条 final 消息的内容
      
      // 查找 final channel 的消息
      const finalMessage = aiResponse.find(msg => msg.channel === 'final');
      if (finalMessage) {
        content = finalMessage.content || finalMessage.message || '';
      } else {
        // 如果没有找到 final，查找 assistant 角色的消息
        const assistantMessage = aiResponse.find(msg => msg.role === 'assistant');
        if (assistantMessage) {
          content = assistantMessage.content || assistantMessage.message || '';
        } else {
          // 获取所有有内容的消息（排除 analysis 等中间过程）
          const contentMessages = aiResponse.filter(msg => 
            (msg.content || msg.message) && msg.channel !== 'analysis'
          );
          if (contentMessages.length > 0) {
            content = contentMessages
              .map(msg => msg.content || msg.message)
              .join('\n\n');
          }
        }
      }
    } else if (aiResponse) {
      // 尝试多种可能的字段
      content = aiResponse.response || 
                aiResponse.result || 
                aiResponse.content || 
                aiResponse.text || 
                '';
      
      // 如果还是没有内容，检查是否有 messages 数组
      if (!content && aiResponse.messages && Array.isArray(aiResponse.messages)) {
        const finalMsg = aiResponse.messages.find(msg => msg.channel === 'final');
        content = finalMsg ? (finalMsg.content || '') : '';
      }
    }
    } catch (error) {
      console.error('Error in handleResponsesJsonResponse:', error);
      console.error('Error stack:', error.stack);
      // 发生错误时，返回错误信息而不是抛出
      content = `Error processing response: ${error.message}`;
    }
    
    // 确保 content 是字符串
    if (typeof content !== 'string') {
      content = String(content);
    }
    
    return new Response(JSON.stringify({
      id: uuid,
      object: 'chat.completion',
      created,
      model,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: content || '',
        },
        logprobs: null,
        finish_reason: 'stop',
      }],
      usage: {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      },
      system_fingerprint: null,
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },

  // 处理非流式 JSON 响应（Chat Completions API）
  handleJsonResponse(aiResponse, model, uuid, created) {
    // 提取响应内容
    const content = aiResponse.response || aiResponse.content || '';
    
    return new Response(JSON.stringify({
      id: uuid,
      object: 'chat.completion',
      created,
      model,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: content || '',
        },
        logprobs: null,
        finish_reason: 'stop',
      }],
      usage: {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      },
      system_fingerprint: null,
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },

  // 处理 Responses API 的流式响应
  handleResponsesStreamResponse(stream, model, uuid, created) {
    // Responses API 流式响应处理
    if (!stream || typeof stream.getReader !== 'function') {
      // 如果不是流，返回为普通响应
      console.log('Not a stream, handling as JSON');
      return this.handleResponsesJsonResponse(stream, model, uuid, created);
    }
    
    return this.handleStreamResponse(stream, model, uuid, created);
  },

  // 统一错误响应
  errorResponse(message, status = 400) {
    return new Response(JSON.stringify({
      error: {
        message,
        type: 'invalid_request_error',
        code: status,
      },
    }), {
      status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  },
};
