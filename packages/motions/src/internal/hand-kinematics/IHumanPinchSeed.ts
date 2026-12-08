import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A solved pad-opposition seed, wrist-relative (`solveHumanPinchSeed`).
 */
export interface IHumanPinchSeed {
  /**
   * Clinical joint degrees for the complete hand.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];

  /**
   * The pads' midpoint relative to the neutral wrist, metres.
   */
  contact: IAutoMovieVector3;

  /**
   * The opposition axis, from the index pad to the thumb pad: the index pad's
   * normal.
   */
  axis: IAutoMovieVector3;

  /**
   * Whether the pads oppose within the contact tolerance at the width.
   */
  met: boolean;
}
