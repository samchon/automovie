import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

/**
 * Prepare a shape used by one or more fixed pairs. An invalid shape retains
 * the dynamic path, so the existing prediction and bounds checks still decide
 * whether and when its exact geometry is queried.
 */
export function preparePhysicalGeometryShape(
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  collider: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose">,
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
        native: AutoMovieCorePhysics.prepareShapeContact(collider.shape),
      };
    } catch {
      return { collider };
    }
  return { collider };
}
