import type {
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A limb solid at one displayed placement in the passage frame. */
export interface ISockObservedSolid {
  /** The solid's placement. */
  pose: IAutoMovieRigidTransform;

  /** The solid's bounds at that placement. */
  bounds: IAutoMoviePropBox;
}
