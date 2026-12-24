import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * One length when exactly one foot bears as the action is entered, and another
 * when both feet bear or neither does.
 *
 * It times the operation of the same tag,
 * `IAutoMovieMotionHumanPartOneFooted`.
 *
 * @example
 *   // Recover for 0.32 s after a step that left a foot up.
 *   const recover: IAutoMovieMotionHumanPhasesOneFooted = {
 *     type: "oneFooted",
 *     match: 0.32,
 *     otherwise: 0,
 *   };
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesOneFooted {
  /** The variant's tag. */
  type: "oneFooted";

  /** The length when exactly one foot bears. */
  match: IAutoMovieMotionHumanPhases.Length;

  /** The length otherwise. */
  otherwise: IAutoMovieMotionHumanPhases.Length;
}
