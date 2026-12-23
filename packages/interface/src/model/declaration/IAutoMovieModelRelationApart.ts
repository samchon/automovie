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
   * Holds the distance through the whole travel of the joints between them, in every
   * combination, and not only at its ends: two pads that pass each other as they
   * turn, a crank arm beside its frame. A joint without an end makes one turn.
   *
   * Between two readings a pass closer by less than a millimetre can stay unseen.
   * Things that graze over most of their travel can be refused as too many to read.
   */
  readonly through?: true;
}
