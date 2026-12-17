import type { IFrameBufferSlot } from "./IFrameBufferSlot";

/**
 * Keep at most one idle backing per private page. Simultaneous uploads always
 * need distinct storage. The weak keys retain no cancelled or failed upload.
 */
export function createFrameBufferSlot(): IFrameBufferSlot {
  let issued: WeakMap<ArrayBufferLike, Buffer> = new WeakMap();
  let idle: Buffer | undefined;
  return {
    acquire(length: number): Buffer {
      // Each key must identify one raster, even below Node's slab threshold.
      const frame: Buffer = idle?.length === length ? idle : Buffer.allocUnsafeSlow(length);
      idle = undefined;
      issued.set(frame.buffer, frame);
      return frame;
    },
    release(bytes: Uint8Array): void {
      const frame: Buffer | undefined = issued.get(bytes.buffer);
      if (frame === undefined || bytes.byteOffset !== frame.byteOffset ||
          bytes.byteLength !== frame.byteLength || frame.byteLength === 0) return;
      issued.delete(bytes.buffer);
      idle ??= frame;
    },
    clear(): void {
      idle = undefined;
      issued = new WeakMap();
    },
  };
}
