/** A climbing route's measure (`AutoMovieMotionHumanBase.measureClimb`). */
export interface IAutoMovieMotionHumanBaseClimbed {
  /** Measured. */
  success: true;

  /** How many times a limb changes its hold along the route. */
  moves: number;

  /** Seconds from the first limb's leaving to the last limb's landing. */
  duration: number;
}
