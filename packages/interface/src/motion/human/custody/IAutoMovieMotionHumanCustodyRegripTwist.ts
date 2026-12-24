/**
 * The hand and the prop turned together about one of the prop's axes (a key
 * turned in a lock, a cap unscrewed).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyRegripTwist {
  /** The variant. */
  type: "twist";
  /** The prop's site whose +X is the axis; its translation lies on the axis. */
  axis: string;
  /**
   * The turn about the axis, degrees, right-handed about its +X (positive
   * counter-clockwise seen from +X looking back at the origin).
   */
  angle: number;
}
