/**
 * The trunk's incline from the vertical, degrees, and the body's sink onto
 * bent knees, metres.
 */
export interface IStance {
  /**
   * Degrees from the vertical, from the push's lean to `RANGE`.
   */
  incline: number;

  /**
   * Metres, not negative.
   */
  sink: number;
}
