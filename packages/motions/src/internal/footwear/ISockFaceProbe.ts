import type {
  AutoMovieCorePhysics,
  AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A limb solid's exact contact geometry and its separation support. */
export interface ISockFaceProbe {
  /** The solid's exact contact geometry. */
  geometry: ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact>;

  /** Place the solid's separation support at a pose in the passage frame. */
  placeSolid(
    pose: IAutoMovieRigidTransform,
  ): AutoMovieCorePhysicsGjkTypes.ISolid;
}
