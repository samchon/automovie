import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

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
 */
export interface IAutoMovieMotionHumanPhasesPart {
  /** The variant's tag. */
  type: "part";

  /** The whole length. It is settled once for every phase that divides it. */
  of: IAutoMovieMotionHumanPhases.Length;

  /**
   * The part of it this phase takes; it may exceed 1.
   *
   * @minimum 0
   */
  share: number;
}
