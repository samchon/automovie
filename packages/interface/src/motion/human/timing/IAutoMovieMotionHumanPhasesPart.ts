import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPhasesRanged } from "./IAutoMovieMotionHumanPhasesRanged";

/**
 * A part of another length, so that several phases divide one duration.
 *
 * @example
 *   // Two phases that divide the action's own `duration` parameter.
 *   const of = { type: "parameter", name: "duration" } as const;
 *   const phases = [
 *     { name: "rise", length: { type: "part", of, share: 0.4 } },
 *     { name: "fall", length: { type: "part", of, share: 0.6 } },
 *   ];
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesPart {
  /** The variant's tag. */
  type: "part";

  /**
   * The whole length. It is settled once for every phase that divides it, so it
   * cannot depend on the second a phase opens at: an absolute end, a cycle span
   * and a beat are refused.
   */
  of: IAutoMovieMotionHumanPhases.Length;

  /**
   * The part of it this phase takes; it may exceed 1. A range is a factor drawn
   * once per key, so phases that name one key stretch together.
   *
   * @minimum 0
   */
  share: number | IAutoMovieMotionHumanPhasesRanged;
}
