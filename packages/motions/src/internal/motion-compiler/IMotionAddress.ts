import type { IAutoMovieMotionOccurrence } from "@automovie/interface";

import type { MotionStage } from "./MotionStage";

/** An executed occurrence, including retries and independent consumers. */
export interface IMotionAddress extends IAutoMovieMotionOccurrence {
  /**
   * Zero-based attempt within this stage.
   *
   * @minimum 0
   */
  readonly attempt: number;

  /** The stage that demanded the result. */
  readonly stage: MotionStage;

  /**
   * Requesting operation in the bound plan.
   *
   * @minimum 0
   */
  readonly consumer: number;

  /**
   * Zero-based reconciliation pass within this schedule binding.
   *
   * @minimum 0
   */
  readonly pass?: number;

  /**
   * Attempt of the outer placement that demanded this nested operation.
   *
   * @minimum 0
   */
  readonly callerAttempt?: number;

  /**
   * Placement whose settlement is being requested.
   *
   * @minimum 0
   */
  readonly placementAttempt?: number;
}
