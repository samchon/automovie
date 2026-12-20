/** Retain a successful decision only after loading the requested bundle. */
export interface IAutoMovieCompilerBundle {
  readonly identity: string;
  readonly compilerDigest: string;
  /** Load these detached bytes in a fresh module. Null keeps the current session. */
  readonly bytes: Uint8Array | null;
}
