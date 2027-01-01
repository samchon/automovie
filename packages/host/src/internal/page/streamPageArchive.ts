import type { FileHandle } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { finished } from "node:stream/promises";

/**
 * Stream one measured file through one reserved buffer. Wait for each write
 * callback before reusing its bytes, even when the socket accepts more.
 * The server destroys unfinished responses on shutdown.
 */
export async function streamPageArchive(
  file: FileHandle,
  size: number,
  response: ServerResponse,
  capacity: number,
  signal: AbortSignal,
): Promise<void> {
  signal.throwIfAborted();
  const buffer: Buffer = Buffer.allocUnsafeSlow(Math.min(size, capacity));
  let position: number = 0;
  while (position < size) {
    if (response.destroyed) return;
    const { bytesRead } = await file.read(
      buffer, 0, Math.min(buffer.length, size - position), position,
    );
    signal.throwIfAborted();
    if (response.destroyed) return;
    if (bytesRead === 0) throw new Error("Truncated archive");
    position += bytesRead;
    const written: Promise<void> = new Promise((resolve, reject) => {
      function finish(error?: Error | null): void {
        response.off("close", finish);
        response.off("error", finish);
        if (error) reject(error);
        else resolve();
      }
      response.once("close", finish);
      response.once("error", finish);
      try {
        response.write(buffer.subarray(0, bytesRead), finish);
      } catch (error) {
        response.off("close", finish);
        response.off("error", finish);
        reject(error);
      }
    });
    await written;
  }
  if (response.destroyed) return;
  response.end();
  await finished(response, { cleanup: true });
}
