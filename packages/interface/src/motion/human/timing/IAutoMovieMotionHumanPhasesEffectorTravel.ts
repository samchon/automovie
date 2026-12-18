import type { IAutoMovieMotionHumanReach } from "../reach/IAutoMovieMotionHumanReach";

/**
 * The straight-line distance from where the entry posture holds an effector to
 * its contact goal, measured at the action's start. The target is read there
 * even when the phase opens later or the target moves.
 */
export interface IAutoMovieMotionHumanPhasesEffectorTravel
  extends Pick<IAutoMovieMotionHumanReach.IMeasure, "limb" | "side" | "target" | "effector"> {
  /** Measure the effector's travel to its goal. */
  type: "effector";
}
