import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieSkinHelperBone } from "./AutoMovieSkinHelperBone";
import type { AutoMovieSkinJoint } from "./AutoMovieSkinJoint";

/**
 * A plane that a chain of helpers rests on and never passes, as the tongue
 * rests on the floor of the mouth.
 *
 * Every vector is in the frame of the joint that the first helper of `chain`
 * rides, metres, with the helpers at rest. That joint carries the plane. The
 * limit applies to the finished sum of poses, channels, follows and drivers,
 * after each range and closure.
 */
export interface IAutoMovieHelperFloor {
  /** Direction out of the plane. Any length but zero. */
  normal: IAutoMovieVector3;

  /** Distance from the origin to the plane along the direction of `normal`. */
  offset: number;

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
   * Skin points that the plane stops. What the turns of the chain leave below
   * the plane is raised by a slide of the first helper, even past its slide
   * range.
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

  /** A linearly skinned point. A point that rests lower keeps its rest height. */
  export interface IPoint {
    /** Place at rest. */
    position: IAutoMovieVector3;

    /** Joints that carry it: the one that carries the plane, or helpers on it. */
    joints: AutoMovieSkinJoint[];

    /** Share of each joint. They sum to one. */
    weights: number[];
  }
}
