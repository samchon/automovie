import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";

/**
 * A coordinate that may only move while another one lies in a range.
 *
 * It is the short form of a tie that holds what it finds. A catch that takes only at a
 * certain value, or that several coordinates open, is a `sum` of the one coordinate with
 * `while` and `at`.
 */
export interface IAutoMovieRigCouplingLatch {
  /** The variant. */
  readonly type: "latch";

  /** Id among the couplings. */
  readonly id: string;

  /** The coordinate that is locked at its present value. */
  readonly locked: IAutoMovieRigCoordinate;

  /** The coordinate that frees it. */
  readonly by: IAutoMovieRigCoordinate;

  /** Values of `by` at which `locked` may move. */
  readonly free: IAutoMovieRigRange;
}
