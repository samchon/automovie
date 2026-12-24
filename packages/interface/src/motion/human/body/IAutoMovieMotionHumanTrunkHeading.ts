/**
 * A direction fixed in the performer's floor frame.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanTrunkHeading {
  /** The variant. */
  type: "heading";

  /**
   * Degrees about +Y from the facing at the window's opening, positive
   * toward the performer's left: 0 forward, 90 to the left, 180 back.
   */
  azimuth: number;
}
