import type { ITieState } from "./ITieState";

/** A second at which some tie changes. */
export interface INextTieChange {
  /** The second. */
  readonly second: number;

  /** What each coupling remembers from there on, in the order of the couplings. */
  readonly states: readonly ITieState[];
}
