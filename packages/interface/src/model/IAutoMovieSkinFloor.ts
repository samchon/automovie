import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigCoordinate } from "../rig/IAutoMovieRigCoordinate";

/**
 * A floor on which a chain of links lies and that it never passes, as the tongue lies on the floor
 * of the mouth and slides out over the lower teeth.
 *
 * The link that carries the first one of `chain` carries the floor too. Every vector is in its
 * frame, metres, with the rig at rest. The floor holds after the ranges and the couplings.
 */
export interface IAutoMovieSkinFloor extends IAutoMovieSkinFloor.IPlane {
  /**
   * What the links reach over the floor. Absent, nothing.
   *
   * They move from rest toward their pose, lying on the floor, and halt where a point that they
   * carry by half or more would pass the ceiling.
   */
  readonly ceiling?: IAutoMovieSkinFloor.ICeiling;

  /**
   * The turns that lay the links down, each of a link that hangs on the one before. Each stops
   * where the next link, or `end`, comes to its clearance.
   *
   * @minItems 1
   */
  readonly chain: readonly IAutoMovieSkinFloor.IJoint[];

  /** Free end of the last link. */
  readonly end: IAutoMovieSkinFloor.IEnd;

  /**
   * Points of the skin that the floor and the ceiling stop. What the turns of the chain leave
   * below the floor is raised with the whole chain, also where no axis of its joint slides so.
   */
  readonly points: readonly IAutoMovieSkinFloor.IPoint[];
}
export namespace IAutoMovieSkinFloor {
  /** A plane with what stands out of it. */
  export interface IPlane {
    /** Direction out of the plane, to the links. Any length but zero. */
    readonly normal: IAutoMovieVector3;

    /** Distance from the origin to the plane along the direction of `normal`. */
    readonly offset: number;

    /** What stands on the plane. Absent, it is flat. */
    readonly relief?: IRelief;
  }

  /**
   * A surface over the floor that does not go with it, as the skull carries the palate and the
   * upper teeth over the jaw.
   */
  export interface ICeiling extends IPlane {
    /** Id of the link that carries it. */
    readonly link: string;
  }

  /** One turn of the chain. */
  export interface IJoint {
    /** A turning axis of the joint that leads to the link. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /**
     * Least height of the origin of the link over the plane. One that rests lower keeps its
     * height at rest.
     *
     * @minimum 0
     */
    readonly clearance: number;
  }

  /** The end of a chain. */
  export interface IEnd {
    /** Place at rest. */
    readonly position: IAutoMovieVector3;

    /**
     * Least height over the plane. An end that rests lower keeps its height at rest.
     *
     * @minimum 0
     */
    readonly clearance: number;
  }

  /**
   * Heights over a plane on a square grid, linear between its corners. Outside of the grid the
   * nearest edge holds.
   */
  export interface IRelief {
    /** First corner of the grid. Its height over the plane is not read. */
    readonly corner: IAutoMovieVector3;

    /**
     * Direction from one corner of a row to the next. Its part along the plane counts, any length
     * but zero. Rows follow each other along the normal crossed with this direction.
     */
    readonly along: IAutoMovieVector3;

    /**
     * Distance between two neighbours, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly step: number;

    /**
     * Corners in a row.
     *
     * @type uint32
     * @minimum 2
     */
    readonly columns: number;

    /** Height of each corner over the plane, metres, row after row, two rows or more. */
    readonly heights: readonly number[];
  }

  /**
   * A point of the skin. One that rests under the floor or over the ceiling keeps its depth at
   * rest there.
   */
  export interface IPoint {
    /** Place at rest. */
    readonly position: IAutoMovieVector3;

    /** Ids of the links that carry it: the one that carries the floor, or links on it. */
    readonly links: readonly string[];

    /** Share of each link. They sum to one. */
    readonly weights: readonly number[];
  }
}
