import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * A placed sphere with its certified lower squared distance for outside probes.
 */
export interface IHumanAuditProbeBall extends IAutoMovieMotionHumanColliders.IBall {
  /**
   * Infinity where the ordinary square root does not certify the radius.
   */
  outsideSquared: number;
}
