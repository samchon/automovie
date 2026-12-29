/** Active synchronous dependency-trace collector pushed by `request.trace`. */
export interface ITrace {
  /** `IStore.recordDepth` at the point where this trace scope began. */
  readonly depth: number;
  /** Canonical deduplicated direct input read tokens observed at `depth`. */
  readonly inputs: Set<string>;
  /** Dependencies as observed at `depth`, independent of the records' later lifetimes. */
  readonly recordDigests: Set<string>;
  /** False once any unversioned provider, stale view, or admission failure is observed. */
  complete: boolean;
}
