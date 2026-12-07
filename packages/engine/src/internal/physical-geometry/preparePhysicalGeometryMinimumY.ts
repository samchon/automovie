import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalShapeBoundsLowest } from "../physical-bounds/preparePhysicalShapeBoundsLowest";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

/** Bind a floor query while its parent pose remains live. */
export function preparePhysicalGeometryMinimumY(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  shape: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
): (pose: IAutoMovieRigidTransform) => number {
  if (
    NativePhysicalGeometryQueries.stock(
      geometry,
      "minimumY",
      NativePhysicalGeometryQueries.minimumYMethod,
    )
  ) {
    try {
      const read = preparePhysicalShapeBoundsLowest(
        shape.shape,
      );
      return (pose) => {
        const requested: IAutoMoviePreparePhysicalGeometry.IQueries["minimumY"] =
          geometry.minimumY;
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
