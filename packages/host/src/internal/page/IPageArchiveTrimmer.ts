/** Keeps the stored archives of a production within their limit while a server stores more. */
export interface IPageArchiveTrimmer {
  /** Count what was stored, and trim when the store can be too large. It never throws. */
  readonly stored: (bytes: number) => Promise<void>;

  /** Trim once more what was stored since the last trim, also by its age. It never throws. */
  readonly close: () => Promise<void>;
}
