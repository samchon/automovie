import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * How strongly a discipline's fault shows in this occurrence, from 0 to 1. Use
 * it as the peak of the movement that shows the fault.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanQuantityFault
  extends IAutoMovieMotionHumanVariation.IFaultProps {
  /** The variant's tag. */
  type: "fault";
}
