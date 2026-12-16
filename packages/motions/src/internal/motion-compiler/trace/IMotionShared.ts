import type { IAutoMovieMotionOccurrence } from "@automovie/interface";

import type { IMotionExecution } from "./IMotionExecution";

/** The exact producer and inputs whose result this consumer reused. */
export interface IMotionShared extends IMotionExecution {
  readonly type: "shared";
  /**
   * Canonical semantic slot distinct from the consumer's local result.
   *
   * @minimum 0
   */
  readonly canonical: number;
  /** Exact producing occurrence for a result shared across calls or iterations. */
  readonly producer?: IAutoMovieMotionOccurrence;
  /** Binding generation of the original computation, when retained. */
  readonly producerGeneration?: number;
  /** Explicit input revisions in operand order. Empty for unversioned projections. */
  readonly versions: readonly number[];
}
