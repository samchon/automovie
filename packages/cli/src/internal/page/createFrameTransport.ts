import type { IncomingMessage, ServerResponse } from "node:http";

import type { IFrameTransport } from "./IFrameTransport";

/**
 * Create a same-origin binary HTTP frame transport bound to `127.0.0.1:<port>`.
 *
 * Each issued URL reserves one transfer. Consume or discard it on completion
 * or timeout. An unreserved or already used URL cannot retain bytes. Known
 * lengths use a single buffer rather than intermediate copies or Base64.
 */
export function createFrameTransport(port: number): IFrameTransport {
  const transfers: Map<string, IFrameTransfer> = new Map();

  function discard(id: string): void {
    const transfer: IFrameTransfer | undefined = transfers.get(id);
    transfers.delete(id);
    transfer?.cancel?.();
  }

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
      req.resume();
      res.statusCode = 400;
      res.end("Missing frame transfer id");
      return;
    }
    const transfer: IFrameTransfer | undefined = transfers.get(id);
    if (
      transfer === undefined ||
      transfer.cancel !== undefined ||
      transfer.bytes !== undefined
    ) {
      req.resume();
      res.statusCode = 404;
      res.end();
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
    function release(): void {
      settled = true;
      fixed = undefined;
      chunks.length = 0;
    }

    transfer.cancel = (): void => {
      release();
      res.statusCode = 404;
      res.end();
    };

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
      if (settled) return;
      release();
      transfers.delete(id);
    });

    req.on("end", (): void => {
      if (settled) return;
      transfer.bytes =
        fixed !== undefined
          ? offset === fixed.length
            ? fixed
            : fixed.subarray(0, offset)
          : Buffer.concat(chunks);
      release();
      delete transfer.cancel;
      res.statusCode = 204;
      res.end();
    });
  }

  return {
    handle: {
      url: (id: string): string => {
        if (transfers.has(id))
          throw new Error(`Frame transfer ${id} is already reserved`);
        transfers.set(id, {});
        return `http://127.0.0.1:${port}${FRAME_ENDPOINT_PATH}?id=${encodeURIComponent(id)}`;
      },
      take: (id: string): Uint8Array | undefined => {
        const bytes: Uint8Array | undefined = transfers.get(id)?.bytes;
        discard(id);
        return bytes;
      },
      discard,
    },
    middleware,
    clear: (): void => {
      for (const id of transfers.keys()) discard(id);
    },
  };
}

/** One requested frame and either its live upload or its completed bytes. */
interface IFrameTransfer {
  cancel?: () => void;
  bytes?: Uint8Array;
}

/** Path mounted on the draw page's server for raw RGBA uploads. */
const FRAME_ENDPOINT_PATH: string = "/__automovie/frame";
