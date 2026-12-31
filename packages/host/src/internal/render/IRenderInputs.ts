/** One reading of the production, its browser and its machine. */
export interface IRenderInputs {
  /** All inputs, including files outside the compiled schedule. */
  readonly identity: string;
  /** The linked modules measured in this same generation, when requested. */
  readonly sdk?: string;
  /**
   * Identity of every shared construction and drawing input. Null when the
   * host can enumerate files but cannot account for the mounted callbacks.
   */
  readonly environment: string | null;
  /** Production-relative paths and the digests used for the full identity. */
  readonly files: ReadonlyMap<string, string>;
  /** Immutable assets proved to be read only by their projected consumers. */
  readonly projectedAssets?: ReadonlySet<string>;
  /** Present only for a private mount owned throughout the render attempt. */
  readonly mounted?: {
    readonly subject: string;
    readonly backend: string;
    readonly depth: boolean;
    active(): boolean;
  };
  /** File versions for this attempt only. Equal bytes may belong to a later edit. */
  readonly generation?: string;
  /** Recheck this command's inputs before certifying the delivery. */
  readonly current?: () => Promise<boolean>;
  /** Read a delivery asset from the same generation as the mounted file set. */
  readonly read?: (file: string) => Promise<Uint8Array>;
}
