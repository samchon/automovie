import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Shape = Omit<Collider, "pose">;
type Pose = IAutoMovieRigidTransform;

/** Bind a floor query while its parent pose remains live. */
export function preparePhysicalGeometryMinimumY(
  geometry: Queries,
  shape: Shape,
): (pose: Pose) => number {
  if (
    NativePhysicalGeometryQueries.stock(
      geometry,
      "minimumY",
      NativePhysicalGeometryQueries.minimumYMethod,
    )
  ) {
    try {
      const read = AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(
        shape.shape,
      );
      return (pose) => {
        const requested: Queries["minimumY"] = geometry.minimumY;
        return requested === NativePhysicalGeometryQueries.minimumYMethod
          ? read(pose)
          : Reflect.apply(requested, geometry, [{ ...shape, pose }]);
      };
    } catch {
      // Let the original method report invalid fixed geometry at query time.
    }
  }
  return (pose) => geometry.minimumY({ ...shape, pose });
}
