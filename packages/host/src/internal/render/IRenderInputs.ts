/** One reading of the production, its browser and its machine. */
export interface IRenderInputs {
  /** All inputs, including files outside the compiled schedule. */
  readonly identity: string;
  /**
   * Identity of every shared construction and drawing input. Null when the
   * host can enumerate files but cannot account for the mounted callbacks.
   */
  readonly environment: string | null;
  /** Production-relative paths and the digests used for the full identity. */
  readonly files: ReadonlyMap<string, string>;
}
