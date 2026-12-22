/** The fall of an inverted pendulum. */
export interface IPreparedTopple {
  /** The pendulum's length, metres. */
  readonly height: number;

  /** Seconds until it lies level. */
  readonly seconds: number;

  /** Its turn from the vertical, radians, level from {@link seconds} on. */
  angle(second: number): number;
}
