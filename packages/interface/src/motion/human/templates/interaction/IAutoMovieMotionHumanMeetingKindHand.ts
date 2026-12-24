import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanMeeting } from "./IAutoMovieMotionHumanMeeting";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/**
 * A hand surface held at a height band, with the way it faces.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanMeetingKindHand {
  /** The variant's tag. */
  type: "hand";

  /** The contacting surface of the role's acting hand. */
  surface: IAutoMovieMotionHumanHand.Surface;

  /** The hand's shape at the contact. */
  shape: IAutoMovieMotionHumanHand.Shape;

  /**
   * The height band the role brings the hand to, on its own body; the
   * contact lies at the mean of the hand roles' bands.
   */
  height: IAutoMovieMotionHumanTargetGrid.Height;

  /** Which way the surface's outward normal faces at the contact. */
  facing: IAutoMovieMotionHumanMeeting.KindFacing;
}
