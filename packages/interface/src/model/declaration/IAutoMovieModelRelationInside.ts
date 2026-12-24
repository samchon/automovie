import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";

/**
 * Things that lie wholly inside a part: a lock in its door, the foot of a
 * column in its sleeve.
 *
 * The part counts as the convex hull of its solids, so a tube holds what stands
 * in its bore. What slides straight between two places inside it stays inside. A
 * repeated part holds the things repeated with it, copy by copy.
 */
export interface IAutoMovieModelRelationInside<Id extends string = string> {
  readonly type: "inside";

  /**
   * The things inside.
   *
   * @minItems 1
   */
  readonly things: readonly IAutoMovieModelRelation.Thing<Id>[];

  /** The part that holds them. Its solids move as one. */
  readonly of: string;

  /**
   * Least distance to the part's surface, metres. At zero they may touch it.
   *
   * @minimum 0
   * @default 0
   */
  readonly margin?: number;

  /**
   * The poses at which it holds, such as a lid that is shut. A joint that a pose leaves
   * out rests. Absent, it holds over the whole travel of the joints.
   *
   * @minItems 1
   */
  readonly poses?: readonly (readonly IAutoMovieModelRelation.IStand<Id>[])[];
}
