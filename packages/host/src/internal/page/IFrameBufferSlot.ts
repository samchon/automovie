/**
 * One idle raster for an owned video invocation.
 *
 * The writer returns each full view once, after hashing and all asynchronous
 * reads. Other HTTP users transfer permanent ownership and never use this slot.
 */
export interface IFrameBufferSlot {
  /** Borrow a released exact-size buffer or allocate independent storage. */
  acquire(length: number): Buffer;

  /** Return a completed transport raster. Ignore other sources such as checkpoints. */
  release(bytes: Uint8Array): void;

  /** Forget idle storage and invalidate outstanding returns. */
  clear(): void;
}
