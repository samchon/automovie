import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Shape = Omit<Collider, "pose">;

/**
 * Prepare a shape used by one or more fixed pairs. An invalid shape retains
 * the dynamic path, so the existing prediction and bounds checks still decide
 * whether and when its exact geometry is queried.
 */
export function preparePhysicalGeometryShape(
  geometry: Queries,
  collider: Shape,
): IPreparedPhysicalGeometryShape {
  if (
    NativePhysicalGeometryQueries.stock(
      geometry,
      "contact",
      NativePhysicalGeometryQueries.contactMethod,
    )
  )
    try {
      return {
        collider,
        native: AutoMovieEnginePhysics.prepareShapeContact(collider.shape),
      };
    } catch {
      return { collider };
    }
  return { collider };
}
