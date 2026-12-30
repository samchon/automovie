import { constants } from "node:buffer";
import type { IncomingMessage, ServerResponse } from "node:http";

import type { IFrameBufferSlot } from "./IFrameBufferSlot";
import type { IFrameTransfer } from "./IFrameTransfer";
import type { IFrameTransport } from "./IFrameTransport";

/**
 * Create a same-origin binary HTTP frame transport bound to `127.0.0.1:<port>`.
 *
 * Each issued URL reserves one exact raster. Consume or discard it on
 * completion or timeout. An unreserved or already used URL cannot retain
 * bytes. Each upload uses one frame-sized buffer without Base64.
 */
export function createFrameTransport(
  port: number,
  slot?: IFrameBufferSlot,
): IFrameTransport {
  const endpoint: string = `http://127.0.0.1:${port}/__automovie/frame?id=`;
  const transfers: Map<string, IFrameTransfer> = new Map();

  function discard(id: string): void {
    const transfer: IFrameTransfer | undefined = transfers.get(id);
    transfers.delete(id);
    transfer?.cancel?.();
    if (transfer?.bytes) slot?.release(transfer.bytes);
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
    if (
      headerLength !== undefined && Number(headerLength) !== transfer.length
    ) {
      discard(id);
      req.resume();
      res.statusCode = 400;
      res.end(`Expected ${transfer.length} frame bytes`);
      return;
    }

    let buffer: Buffer | undefined = slot?.acquire(transfer.length) ??
      Buffer.allocUnsafe(transfer.length);
    let offset: number = 0;
    const finish: (status: number, reason?: string) => void =
      (status: number, reason?: string): void => {
        if (status !== 204 && buffer) slot?.release(buffer);
        buffer = undefined;
        delete transfer.cancel;
        if (status !== 204) transfers.delete(id);
        res.statusCode = status;
        res.end(reason);
      };
    transfer.cancel = (): void => finish(404);

    req.on("data", (chunk: Buffer): void => {
      if (buffer === undefined) return;
      if (offset + chunk.length > buffer.length) {
        finish(400, `Expected ${transfer.length} frame bytes`);
        return;
      }
      chunk.copy(buffer, offset);
      offset += chunk.length;
    });

    req.on("error", (): void => {
      if (buffer !== undefined) finish(400);
    });
    req.once("aborted", (): void => {
      if (buffer !== undefined) finish(400);
    });

    req.on("end", (): void => {
      if (buffer === undefined) return;
      if (offset !== buffer.length) {
        finish(400, `Expected ${transfer.length} frame bytes`);
        return;
      }
      transfer.bytes = buffer;
      finish(204);
    });
  }

  return {
    handle: {
      url: (id: string, length: number): string => {
        if (transfers.has(id))
          throw new Error(`Frame transfer ${id} is already reserved`);
        if (
          !Number.isSafeInteger(length) ||
          length < 1 ||
          length > constants.MAX_LENGTH
        )
          throw new RangeError(
            `Frame transfer ${id} has invalid byte length ${length}`,
          );
        transfers.set(id, { length });
        return endpoint + encodeURIComponent(id);
      },
      take: (id: string): Uint8Array | undefined => {
        const bytes: Uint8Array | undefined = transfers.get(id)?.bytes;
        // Transfer ownership to the caller. Only a discarded upload can
        // return to the idle slot before the encoder has borrowed it.
        if (bytes === undefined) discard(id);
        else transfers.delete(id);
        return bytes;
      },
      discard,
    },
    middleware,
    clear: (): void => {
      for (const id of transfers.keys()) discard(id);
      slot?.clear();
    },
  };
}
