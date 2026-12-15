import type { IAutoMovieMotionContactFreedom } from "../../contact/IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/** A digit's surface laid on a target at a sequence key. */
export interface IAutoMovieMotionHumanHandSequenceContact {
  /** The variant's tag. */
  type: "contact";

  /** The digit's tip or pad. */
  digit: IAutoMovieMotionHumanHand.DigitSurface;

  /** Where it lies: the origin is the contact point, +Y out of the surface. */
  target: IAutoMovieMotionFrameTarget;

  /** What the contact leaves free; held whole when absent. */
  freedom?: IAutoMovieMotionContactFreedom;

  /** Whether the contact holds until the next key; `true` when absent. */
  hold?: boolean;
}
