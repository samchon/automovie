import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Boundary values for the jump's grounded absorption path.
 */

/**
 * Grounded endpoint in world metres and initial vertical acceleration.
 */
export interface IFitJumpAbsorptionPath {
  /**
   * The world root at the end of absorption, metres.
   */
  root: IAutoMovieVector3;
  /**
   * Upward acceleration at the start of absorption, metres per second
   * squared.
   */
  acceleration: number;
}
