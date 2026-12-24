import type { PathLimitKind } from "./PathLimitKind";

/** A limit and the share of it that is reached. */
export interface ITimingReach {
  /** Number of the curve in the request. */
  readonly track: number;

  /** Which limit. */
  readonly by: PathLimitKind;

  /** Share of the limit. */
  readonly ratio: number;
}
