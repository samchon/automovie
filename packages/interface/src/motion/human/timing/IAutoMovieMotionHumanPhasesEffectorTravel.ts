import type { IAutoMovieMotionHumanReach } from "../reach/IAutoMovieMotionHumanReach";

/**
 * The straight-line distance from where the entry posture holds an effector to
 * its contact goal, measured at the action's start. The target is read there
 * even when the phase opens later or the target moves.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesEffectorTravel extends Pick<
  IAutoMovieMotionHumanReach.IMeasure,
  "limb" | "side" | "target" | "effector"
> {
  /** Measure the effector's travel to its goal. */
  type: "effector";
}
