/** Optional telemetry and digest services for archive preparation. */
export interface IHumanSkinArchiveHost {
  /** Called on entry to each preparation phase. */
  readonly onPhase?: (name: string) => void;

  /**
   * Optional 32-byte SHA-256 trailer digest function forwarded into
   * `AutoMovieHumanPreparedSkin.encode`, allowing Node hosts to supply native
   * `crypto.createHash("sha256")` without adding `node:` imports to
   * `@automovie/human`. Omission falls back to the pure-JS SHA-256 pass.
   */
  readonly digest?: (payload: Uint8Array) => Uint8Array;
}
