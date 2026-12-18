import type { IAutoMovieVector3 } from "@automovie/interface";

/** A single rotational degree of freedom through the translating center of mass. */
export interface IFixedAxisRotation {
  /** Fixed world direction with finite components and nonzero magnitude. */
  readonly axis: IAutoMovieVector3;

  /**
   * Positive finite moment of inertia about this axis, in kilogram square metres.
   *
   * @exclusiveMinimum 0
   */
  readonly momentOfInertia: number;

  /** Signed angular velocity about the world axis at release, in radians per second. Defaults to zero. */
  readonly initialAngularVelocity?: number;
}
