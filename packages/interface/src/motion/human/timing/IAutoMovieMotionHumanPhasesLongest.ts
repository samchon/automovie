import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * The longest of several lengths, for limbs that move together and arrive at one
 * instant.
 *
 * @example
 *   // Both hands lay their tools on the food as the farther one arrives.
 *   const bring: IAutoMovieMotionHumanPhasesLongest = {
 *     type: "longest",
 *     of: [
 *       { type: "aimed", reach: { type: "frames", from: knife, to: cut }, target: 0 },
 *       { type: "aimed", reach: { type: "frames", from: fork, to: held }, target: 0 },
 *     ],
 *   };
 */
export interface IAutoMovieMotionHumanPhasesLongest {
  /** The variant's tag. */
  type: "longest";

  /**
   * The lengths compared.
   *
   * @minItems 1
   */
  of: readonly IAutoMovieMotionHumanPhases.Length[];
}
