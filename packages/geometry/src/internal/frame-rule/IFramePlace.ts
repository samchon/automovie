import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * A frame in the world with the linear rule that makes its velocity.
 *
 * The rule holds for every movement of the links. With their velocities it gives the
 * velocity of the frame, and with their columns for one freedom it gives the column of the
 * frame. So what a frame means is written once.
 */
export interface IFramePlace {
  /** Its place, and its attitude as a unit quaternion. */
  readonly at: IAutoMovieRigidTransform;

  /** What moves it. */
  readonly sources: readonly IFramePlace.ISource[];

  /**
   * The part of its velocity that no link gives, linear in metres per second and turning in
   * radians per second, or `null` when it is not known.
   */
  readonly given: Float64Array | null;
}

export namespace IFramePlace {
  /** One link, or the common mass of one body, that moves a frame. */
  export interface ISource {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link, or -1 for the centre of the body's mass. */
    readonly link: number;

    /**
     * Six rows by six columns: velocity of the source, at the origin of the link, to the
     * velocity of the frame. Both are linear first and turning, in radians, after it, in
     * world axes.
     */
    readonly matrix: Float64Array;
  }

  /** A velocity in world axes with its turning speed in radians per second. */
  export interface ITwist {
    /** Metres per second. */
    readonly linear: IAutoMovieRigidTransform["position"];

    /** Radians per second. */
    readonly angular: IAutoMovieRigidTransform["position"];
  }
}
