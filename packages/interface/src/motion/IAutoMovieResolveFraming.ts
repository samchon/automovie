import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** Data and callback contracts shared by the ResolveFraming operations. */
export namespace IAutoMovieResolveFraming {
  /**
   * Each subject's bounding sphere at the framed instant, by subject id; a
   * framed subject missing here throws.
   */
  export type State = Readonly<Record<string, ISubjectBounds>>;

  /** One subject's bounding sphere. */
  export type ISubjectBounds = {
    /** Sphere centre, world metres. */
    center: IAutoMovieVector3;

    /** Sphere radius, metres. */
    radius: number;
  };

  /** A resolved camera. */
  export interface ICamera {
    /** Camera position, world metres. */
    position: IAutoMovieVector3;

    /** Look-at target, world metres. */
    target: IAutoMovieVector3;

    /** Vertical field of view, radians. */
    fieldOfView: number;

    /** Radius of the framed bounding sphere, metres. */
    radius: number;
  }
}
