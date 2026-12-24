import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";

/**
 * Things that rest wholly on a flat face of a part: a post on its base, a grip
 * on its plate.
 *
 * The place where the thing touches the face lies within the face. What the
 * thing reaches beyond the face without touching it does not count. The part
 * counts as the convex hull of its solids, and the face is the one that fits
 * best. A repeated part carries the things repeated with it, copy by copy.
 */
export interface IAutoMovieModelRelationOn<Id extends string = string> {
  readonly type: "on";

  /**
   * The things that rest.
   *
   * @minItems 1
   */
  readonly things: readonly IAutoMovieModelRelation.Thing<Id>[];

  /** The part that carries them. Its solids move as one. */
  readonly of: string;

  /**
   * Least distance to the face's edge, metres.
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
