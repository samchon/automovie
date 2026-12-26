import type { IAutoMovieModelRelationAbove } from "./IAutoMovieModelRelationAbove";
import type { IAutoMovieModelRelationApart } from "./IAutoMovieModelRelationApart";
import type { IAutoMovieModelRelationClear } from "./IAutoMovieModelRelationClear";
import type { IAutoMovieModelRelationInside } from "./IAutoMovieModelRelationInside";
import type { IAutoMovieModelRelationOn } from "./IAutoMovieModelRelationOn";

/**
 * How things of a model lie to one another or to a plane: apart, clear, inside, on or above.
 *
 * It reads the built parts, so it needs no sum of their sizes. The compiler
 * reads it with each joint that moves the two against one another at rest or
 * at either end of its travel, in every combination, and at seven even places
 * between those ends with the others at rest. A free turn is read around the
 * whole circle. A relation that holds only at some poses states them in
 * `poses` and is read there alone. Where it fails, a finding gives both names,
 * the joints' coordinates and the missing distance. These are samples, so
 * nothing is proven about the places between them.
 *
 * @template Id The model's joint and site ids.
 */
export type IAutoMovieModelRelation<Id extends string = string> =
  | IAutoMovieModelRelationAbove<Id>
  | IAutoMovieModelRelationApart<Id>
  | IAutoMovieModelRelationClear<Id>
  | IAutoMovieModelRelationInside<Id>
  | IAutoMovieModelRelationOn<Id>;

/** What a relation names. */
export namespace IAutoMovieModelRelation {
  /**
   * A part by its id, one end of a part, or a site.
   *
   * The id of an assembly means all its parts, and the declared id of a repeated
   * part or site all its copies. A part without a collider counts as the convex
   * hull of what it draws. A site counts as the flat face within its outline or
   * its width and depth, as the line of its length, as the disc of its `radius`
   * where it states no other size, or as its origin where it has none. The disc has
   * the corners of a round part of that radius, so its edge lies up to a millimetre
   * within the circle. The radius of a joint is its arm and no disc.
   */
  export type Thing<Id extends string = string> = string | IEnd | ISite<Id>;

  /**
   * One end of a part, without the rest of it: the top of a post that goes up into
   * a rail, the root of an arm inside its trunk, the lower end of a pin in its post.
   */
  export interface IEnd {
    /** Id of the part, not of an assembly. */
    readonly part: string;

    /**
     * The way out of the end along the part's own axes, as an anchor's `align`
     * names its bounds. A bar between two anchors ends at `y-min` with its first
     * and at `y-max` with its second.
     *
     * The end is the flat face there, a slanted one too. Without one, as at a tip or
     * a dome, it is the farthest point, and on a rounded bar the ball about it.
     */
    readonly end: "x-min" | "x-max" | "y-min" | "y-max" | "z-min" | "z-max";
  }

  /** Where one joint stands. */
  export interface IStand<Id extends string = string> {
    /** Id of the joint. */
    readonly joint: Id;

    /** Its coordinates, in the order and the units of the joint. */
    readonly at: readonly number[];
  }

  /** A site of the model. */
  export interface ISite<Id extends string = string> {
    /** Id of the site or joint. */
    readonly site: Id;
  }
}
