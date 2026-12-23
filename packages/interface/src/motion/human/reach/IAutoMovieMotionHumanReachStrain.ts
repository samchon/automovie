/**
 * The elbow at the place of least joint strain among those the ranges of
 * motion and the trunk allow (`AutoMovieMotionHumanBend.solve`: each joint's
 * excursion from the hanging arm, squared over half its range).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanReachStrain {
  /** The variant's tag: `strain`. */
  type: "strain";
}
