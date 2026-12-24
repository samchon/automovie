import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieSkinHelperBone } from "./AutoMovieSkinHelperBone";
import type { AutoMovieSkinJoint } from "./AutoMovieSkinJoint";

/**
 * A floor that a chain of helpers rests on and never passes, as the tongue
 * rests on the floor of the mouth and slides out over the lower teeth.
 *
 * Every vector is in the frame of the joint that the first helper of `chain`
 * rides, metres, with every joint at rest. That joint carries the floor. The
 * limit applies to the finished sum of poses, channels, follows and drivers,
 * after each range and closure.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieHelperFloor {
  /** Direction out of the plane. Any length but zero. */
  normal: IAutoMovieVector3;

  /** Distance from the origin to the plane along the direction of `normal`. */
  offset: number;

  /** What stands on the plane. Omitted, the floor is flat. */
  relief?: IAutoMovieHelperFloor.IRelief;

  /**
   * What the helpers reach over the floor. Omitted, nothing.
   *
   * The helpers move from rest toward their pose, lying on the floor, and halt
   * where a point that they carry by half or more would pass the ceiling.
   */
  ceiling?: IAutoMovieHelperFloor.ICeiling;

  /**
   * The helpers that lie down on the plane, each the parent of the next. Each
   * flexion stops where the next joint, or `end`, comes to its clearance.
   *
   * @minItems 1
   */
  chain: IAutoMovieHelperFloor.IJoint[];

  /** Free end of the last helper. */
  end: IAutoMovieHelperFloor.IEnd;

  /**
   * Skin points that the floor and the ceiling stop. What the turns of the
   * chain leave below the floor is raised by a slide of the first helper, even
   * past its slide range.
   */
  points: IAutoMovieHelperFloor.IPoint[];
}
export namespace IAutoMovieHelperFloor {
  /** A helper of the chain. */
  export interface IJoint {
    /** Name of the helper. */
    bone: AutoMovieSkinHelperBone;

    /**
     * Least height of the joint over the plane. A joint that rests lower keeps
     * its rest height.
     *
     * @minimum 0
     */
    clearance: number;
  }

  /** The end of a chain. */
  export interface IEnd {
    /** Place at rest. */
    position: IAutoMovieVector3;

    /**
     * Least height over the plane. An end that rests lower keeps its rest
     * height.
     *
     * @minimum 0
     */
    clearance: number;
  }

  /**
   * Heights over a plane on a square grid, linear between its corners. Outside
   * the grid the nearest edge holds.
   */
  export interface IRelief {
    /** First corner of the grid. Its height over the plane is not read. */
    corner: IAutoMovieVector3;

    /**
     * Direction from one corner of a row to the next. Its part along the plane
     * counts, any length but zero. Rows follow each other along the plane's
     * normal crossed with this direction.
     */
    along: IAutoMovieVector3;

    /**
     * Distance between two neighbours, metres.
     *
     * @exclusiveMinimum 0
     */
    step: number;

    /**
     * Corners in a row.
     *
     * @type uint32
     * @minimum 2
     */
    columns: number;

    /** Height of each corner over the plane, metres, row after row, two rows or more. */
    heights: number[];
  }

  /**
   * A surface over the floor that stands still while the floor's joint turns and
   * slides, as the skull carries the palate and the upper teeth over the jaw. It
   * goes with the parent of the bone that the joint is or hangs from.
   */
  export interface ICeiling {
    /** Direction out of the ceiling, down to the helpers. Any length but zero. */
    normal: IAutoMovieVector3;

    /** Distance from the origin to the plane along the direction of `normal`. */
    offset: number;

    /** What hangs from the plane. Omitted, the ceiling is flat. */
    relief?: IRelief;
  }

  /**
   * A linearly skinned point. A point that rests under the floor or over the
   * ceiling keeps its rest depth there.
   */
  export interface IPoint {
    /** Place at rest. */
    position: IAutoMovieVector3;

    /** Joints that carry it: the one that carries the plane, or helpers on it. */
    joints: AutoMovieSkinJoint[];

    /** Share of each joint. They sum to one. */
    weights: number[];
  }
}
