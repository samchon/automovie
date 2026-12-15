import type { IAutoMovieBeatEndState } from "@automovie/interface";

export interface IPreparedBeatSnapshot {
  /** Independent actor states at a shot-local instant. */
  readonly sample: (instant: number) => IAutoMovieBeatEndState;

  /** Nodes omitted because their supplied bindings failed admission. */
  readonly unresolvedNodes: ReadonlySet<string>;
}
