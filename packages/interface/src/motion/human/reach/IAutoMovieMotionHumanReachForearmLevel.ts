/**
 * The elbow at the height nearest the wrist's, the forearm held level and the
 * elbow out to the arm's side, as a sculler draws the handles past the trunk
 * (Nolte, Rowing Faster, 2nd ed., 2011;
 * `AutoMovieMotionHumanBend.forearmLevel`).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanReachForearmLevel {
  /** The variant's tag: `forearmLevel`. */
  type: "forearmLevel";
}
