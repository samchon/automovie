/**
 * One curve of a way with its limits, as the timing reads it.
 *
 * A number that moves is read by its own cubics. A place or an attitude is read by the
 * square of its slope along its length or angle, a quartic in each piece, because its
 * limits count along that length.
 */
export interface ITimingTrack {
  /** Number of the curve in the request. */
  readonly index: number;

  /** Whether the limits count along a length or an angle. */
  readonly along: boolean;

  /** Parameters at which its pieces begin, and the last one's end. */
  readonly knots: Float64Array;

  /** Four coefficients for each piece: the number itself, or half the change of the squared slope. */
  readonly cubics: Float64Array;

  /** Squared slope at the begin of each piece. Empty for a number. */
  readonly squares: Float64Array;

  /**
   * For each piece of a curve whose slope keeps one line, the local parameters inside it at
   * which the way turns back, rising. The speed has a kink there. Absent for other pieces.
   */
  readonly turns?: readonly (readonly number[] | undefined)[];

  /** Greatest speed, or infinity. */
  readonly speed: number;

  /** Greatest gain of speed, or infinity. */
  readonly gain: number;

  /** Greatest loss of speed, or infinity. */
  readonly braking: number;

  /** Greatest change of acceleration, or infinity. */
  readonly jerk: number;
}
