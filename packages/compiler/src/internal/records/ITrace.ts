import type { IRecord } from "./IRecord";

/** Active synchronous dependency-trace collector pushed by `request.trace`. */
export interface ITrace {
  /** `IStore.recordDepth` at the point where this trace scope began. */
  readonly depth: number;
  /** Canonical deduplicated direct input read tokens observed at `depth`. */
  readonly inputs: Set<string>;
  /** Top-level compiled query records observed at `depth`. */
  readonly records: Set<IRecord>;
  /** False once any unversioned provider, stale view, or admission failure is observed. */
  complete: boolean;
}
