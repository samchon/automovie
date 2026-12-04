import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Pose = IAutoMovieRigidTransform;
type Project = (pose: Pose, point: IAutoMovieVector3) => IAutoMovieVector3;

/** Bind the projected shape while its pose and the point remain live. */
export function preparePhysicalGeometryProjection(
  geometry: Queries,
  shape: IPreparedPhysicalGeometryShape,
): Project {
  const nearest = shape.native?.nearest;
  if (
    nearest === undefined ||
    !NativePhysicalGeometryQueries.stock(
      geometry,
      "project",
      NativePhysicalGeometryQueries.projectMethod,
    )
  )
    return (pose, point) => geometry.project({ ...shape.collider, pose }, point);
  return (pose, point) => {
    const requested: Queries["project"] = geometry.project;
    return requested === NativePhysicalGeometryQueries.projectMethod
      ? { ...nearest(pose, point, point).point }
      : Reflect.apply(requested, geometry, [
          { ...shape.collider, pose },
          point,
        ]);
  };
}
