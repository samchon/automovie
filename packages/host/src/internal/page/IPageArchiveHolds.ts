/** The archives that one running server uses. */
export interface IPageArchiveHolds {
  /**
   * Mark an archive as used until the server closes, and as used now. Call it
   * before the archive is looked for, so that no other process drops it between.
   */
  hold(file: string): Promise<void>;

  /** Give all archives free, at the server's end. */
  release(): Promise<void>;
}
