import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";

/**
 * Things that keep apart: a raised key from its neighbour, a pedal from the
 * floor plate.
 *
 * Every thing of `things` keeps the distance from every other thing of `from`.
 * Naming one repeated part in both keeps its copies apart.
 */
export interface IAutoMovieModelRelationApart<Id extends string = string> {
  readonly type: "apart";

  /**
   * The things on one side.
   *
   * @minItems 1
   */
  readonly things: readonly IAutoMovieModelRelation.Thing<Id>[];

  /**
   * The things on the other side.
   *
   * @minItems 1
   */
  readonly from: readonly IAutoMovieModelRelation.Thing<Id>[];

  /**
   * Least distance between their surfaces, metres. At zero they may touch and
   * may not enter one another.
   *
   * @minimum 0
   * @default 0
   */
  readonly distance?: number;

  /**
   * The poses at which it holds, such as a lid that is shut. A joint that a pose leaves
   * out rests. Absent, it holds over the whole travel of the joints.
   *
   * @minItems 1
   */
  readonly poses?: readonly (readonly IAutoMovieModelRelation.IStand<Id>[])[];
}
