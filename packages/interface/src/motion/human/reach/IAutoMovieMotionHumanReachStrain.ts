/**
 * The elbow at the place of least joint strain among those the ranges of
 * motion and the trunk allow (`AutoMovieMotionHumanBend.solve`: each joint's
 * excursion from the hanging arm, squared over half its range).
 */
export interface IAutoMovieMotionHumanReachStrain {
  /** The variant's tag: `strain`. */
  type: "strain";
}
