import type { IAutoMovieMotionHumanSheath } from "../../human/templates/interaction/IAutoMovieMotionHumanSheath";

/**
 * A carrier hung at its wearer's hip, clear of the pelvis.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMateHip extends IAutoMovieMotionHumanSheath.IHang {
  /** A seat on the body. */
  readonly type: "hip";

  /** The wearer. */
  readonly wearer: string;
}
