import type { IncomingMessage, ServerResponse } from "node:http";

import type { IFrameTransport } from "./IFrameTransport";

/** Path mounted on the draw page's preview server for raw RGBA uploads. */
const FRAME_ENDPOINT_PATH: string = "/__automovie/frame";

/**
 * Create a same-origin binary HTTP frame transport bound to `127.0.0.1:<port>`.
 *
 * Pre-allocates a single `Buffer` when `Content-Length` is known so each frame
 * transfers over loopback TCP without intermediate copies or Base64 encoding.
 */
export function createFrameTransport(port: number): IFrameTransport {
  const frames: Map<string, Uint8Array> = new Map();

  function middleware(
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ): void {
    if (req.method !== "POST") {
      next();
      return;
    }
    const parsed: URL = new URL(req.url ?? "", `http://127.0.0.1:${port}`);
    const id: string | null = parsed.searchParams.get("id");
    if (id === null || id === "") {
      res.statusCode = 400;
      res.end("Missing frame transfer id");
      return;
    }
    const headerLength: string | undefined = req.headers["content-length"];
    const declaredLength: number =
      headerLength !== undefined && /^\d+$/u.test(headerLength)
        ? Number(headerLength)
        : -1;
    let settled: boolean = false;
    let fixed: Buffer | undefined =
      declaredLength >= 0 && Number.isSafeInteger(declaredLength)
        ? Buffer.allocUnsafe(declaredLength)
        : undefined;
    let offset: number = 0;
    const chunks: Buffer[] = [];

    req.on("data", (chunk: Buffer): void => {
      if (settled) return;
      if (fixed !== undefined) {
        if (offset + chunk.length <= fixed.length) {
          chunk.copy(fixed, offset);
          offset += chunk.length;
          return;
        }
        // Fallback if body exceeds Content-Length.
        if (offset > 0) chunks.push(fixed.subarray(0, offset));
        fixed = undefined;
      }
      chunks.push(chunk);
    });

    req.on("error", (): void => {
      settled = true;
      frames.delete(id);
    });

    req.on("end", (): void => {
      if (settled) return;
      settled = true;
      const bytes: Buffer =
        fixed !== undefined
          ? offset === fixed.length
            ? fixed
            : fixed.subarray(0, offset)
          : Buffer.concat(chunks);
      frames.set(id, bytes);
      res.statusCode = 204;
      res.end();
    });
  }

  return {
    handle: {
      url: (id: string): string =>
        `http://127.0.0.1:${port}${FRAME_ENDPOINT_PATH}?id=${encodeURIComponent(id)}`,
      take: (id: string): Uint8Array | undefined => {
        const bytes: Uint8Array | undefined = frames.get(id);
        frames.delete(id);
        return bytes;
      },
      discard: (id: string): void => {
        frames.delete(id);
      },
    },
    middleware,
    clear: (): void => {
      frames.clear();
    },
  };
}
