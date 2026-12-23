import type { IAutoMovieModelRelationAbove } from "./IAutoMovieModelRelationAbove";
import type { IAutoMovieModelRelationApart } from "./IAutoMovieModelRelationApart";
import type { IAutoMovieModelRelationInside } from "./IAutoMovieModelRelationInside";
import type { IAutoMovieModelRelationOn } from "./IAutoMovieModelRelationOn";

/**
 * How two things of a model lie to one another: apart, inside, on or above.
 *
 * It reads the built parts, so it needs no sum of their sizes. The compiler
 * reads it at rest and with each joint that moves the two against one another
 * at rest or at either end of its travel, in every combination. It refuses the
 * model where the relation fails, with both names, the joints' coordinates and
 * the missing distance. It proves nothing about the places between those ends.
 *
 * @template Id The model's joint and site ids.
 */
export type IAutoMovieModelRelation<Id extends string = string> =
  | IAutoMovieModelRelationAbove<Id>
  | IAutoMovieModelRelationApart<Id>
  | IAutoMovieModelRelationInside<Id>
  | IAutoMovieModelRelationOn<Id>;

/** What a relation names. */
export namespace IAutoMovieModelRelation {
  /**
   * A part by its id, or a site.
   *
   * The id of an assembly means all its parts, and the declared id of a repeated
   * part or site all its copies. A part without a collider counts as the convex
   * hull of what it draws. A site counts as the corners of its outline, of its
   * width and depth or of its length, or as its origin where it has no size.
   */
  export type Thing<Id extends string = string> = string | ISite<Id>;

  /** A site of the model. */
  export interface ISite<Id extends string = string> {
    /** Id of the site or joint. */
    readonly site: Id;
  }
}
