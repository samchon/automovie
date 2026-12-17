import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * How strongly a discipline's fault shows in this occurrence, from 0 to 1. Use
 * it as the peak of the movement that shows the fault.
 */
export interface IAutoMovieMotionHumanQuantityFault
  extends IAutoMovieMotionHumanVariation.IFaultProps {
  /** The variant's tag. */
  type: "fault";
}
