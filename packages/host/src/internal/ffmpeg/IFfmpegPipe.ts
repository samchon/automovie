/** Active FFmpeg child process accepting streamed frames on standard input. */
export interface IFfmpegPipe {
  /**
   * Write one frame buffer to FFmpeg's `stdin`, awaiting backpressure (`drain`)
   * when the OS pipe buffer fills and rejecting immediately if FFmpeg exits or
   * fails to start.
   */
  write(chunk: Uint8Array): Promise<void>;

  /**
   * End `stdin` and await process close, resolving with FFmpeg's collected
   * `stderr` log on exit status 0 or rejecting with the exit status and log
   * tail.
   */
  finish(): Promise<string>;

  /**
   * Terminate the child process immediately and await its exit without
   * rejecting, releasing OS handles after an upstream draw or encode error.
   */
  abort(): Promise<void>;
}
