/**
 * A vault's least-speed flight.
 */
export interface IArc {
  /**
   * `h + sqrt(h² + d²)`, metres.
   */
  lift: number;

  /**
   * The launch speed, `sqrt(g lift)`, m/s.
   */
  launch: number;

  /**
   * The launch angle above the level, radians: `atan(lift / d)`.
   */
  angle: number;

  /**
   * The flight's seconds, `d / (launch cos angle)`.
   */
  flight: number;

  /**
   * The launch's rising speed, m/s.
   */
  rise: number;
}
