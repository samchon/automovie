import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * One side of a length cut in two: a lead of its own length, and the rest.
 *
 * Use it where an authored duration includes a movement of known length, such
 * as a hold that includes the closing of the fingers. Two phases that name the
 * same whole and lead fill the whole exactly.
 *
 * @example
 *   // Fingers close within the hold, in at most half of it.
 *   const hold = { type: "split", of: 2, most: 0.5, lead: 0.14 } as const;
 *   const phases = [
 *     { name: "placed", length: { ...hold, take: "lead" } },
 *     { name: "wrapped", length: { ...hold, take: "rest" } },
 *   ];
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesSplit {
  /** The variant's tag. */
  type: "split";

  /** The whole length. */
  of: IAutoMovieMotionHumanPhases.Length;

  /** The lead's length. */
  lead: IAutoMovieMotionHumanPhases.Length;

  /**
   * The greatest share of the whole the lead takes; 1 when absent.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  most?: number;

  /**
   * Refuse a lead longer than its share of the whole, instead of cutting it
   * there. Use it where the whole is authored to contain the lead.
   */
  exact?: true;

  /** The side of the cut this phase lasts. */
  take: "lead" | "rest";
}
