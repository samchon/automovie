import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";

/**
 * Things that stay above what carries the model: a hammock's cloth over the
 * ground, a mouse's wheel over the desk.
 *
 * What carries the model is the plane through its origin, square to its `+Y`.
 */
export interface IAutoMovieModelRelationAbove<Id extends string = string> {
  readonly type: "above";

  /**
   * The things above.
   *
   * @minItems 1
   */
  readonly things: readonly IAutoMovieModelRelation.Thing<Id>[];

  /**
   * Least height of their lowest point, metres. At zero they may touch the
   * plane.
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
