/** Active FFmpeg child process accepting streamed frames on standard input. */
export interface IFfmpegPipe {
  /**
   * Borrow one frame until its write callback succeeds and backpressure clears.
   * A rejected frame cannot be reused.
   */
  write(chunk: Uint8Array): Promise<void>;

  /**
   * End `stdin` and await process close, resolving with the bounded
   * diagnostic suffix on exit status 0 or rejecting with the exit status and log
   * tail.
   */
  finish(): Promise<string>;

  /**
   * Terminate the child process immediately and await its exit without
   * rejecting, releasing OS handles after an upstream draw or encode error.
   */
  abort(): Promise<void>;
}
