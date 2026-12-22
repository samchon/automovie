/**
 * The trunk section's measures at one landmark station: a height where a tape
 * is taken or a landmark stands.
 *
 * Lengths are calibration millimetres in the body frame, `+X` forward and `+Y`
 * up.
 */
export interface IAutoMovieHumanTrunkKey {
  /** Height, mm. */
  y: number;

  /** Half width at the widest point. */
  width: number;

  /** Forward place of the widest point. */
  middle: number;

  /**
   * Front midline's forward place; null at the high hip, whose tape fixes the
   * girth and not where the abdominal wall stands.
   */
  front: number | null;

  /** Back midline's forward place. */
  back: number;

  /** Superellipse exponent of the front quadrant. */
  squareFront: number;

  /** Superellipse exponent of the back quadrant. */
  squareBack: number;
}
