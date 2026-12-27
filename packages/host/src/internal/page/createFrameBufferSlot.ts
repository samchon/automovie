import type { IFrameBufferSlot } from "./IFrameBufferSlot";

/**
 * Keep at most one idle backing per private page. Simultaneous uploads always
 * need distinct storage. The weak keys retain no cancelled or failed upload.
 */
export function createFrameBufferSlot(): IFrameBufferSlot {
  let issued: WeakSet<ArrayBufferLike> = new WeakSet();
  let idle: Buffer | undefined;
  return {
    acquire(length: number): Buffer {
      // Each key must identify one raster, even below Node's slab threshold.
      const frame: Buffer = idle?.length === length ? idle : Buffer.allocUnsafeSlow(length);
      idle = undefined;
      issued.add(frame.buffer);
      return frame;
    },
    release(bytes: Uint8Array): void {
      if (bytes.byteOffset !== 0 || bytes.byteLength === 0 ||
          bytes.byteLength !== bytes.buffer.byteLength || !issued.delete(bytes.buffer)) return;
      idle ??= Buffer.from(bytes.buffer, 0, bytes.byteLength);
    },
    clear(): void {
      idle = undefined;
      issued = new WeakSet();
    },
  };
}
