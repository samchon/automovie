import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { preparePhysicalGeometryQueries } from "./internal/preparePhysicalGeometryQueries";

/** Prepares convex collision queries without a dynamics world. */
export namespace AutoMovieEnginePhysicalGeometry {
  /**
   * Prepare exact convex geometric queries in the engine's own geometry: no
   * dynamics world, steps or impulses. A returned contact keeps a null impulse,
   * so a geometric witness cannot pass for a solver result.
   *
   * A contact is the least signed distance over both colliders' wire frames
   * (`physicalShapePairContact`): exact while they are apart, and the depth of
   * the deepest wire inside the other solid while they overlap. Two colliders
   * whose bounds are farther apart than the prediction on some axis are not
   * queried. The projection of a point is the collider's nearest surface point
   * (`physicalShapeNearest`), from inside as from outside.
   */
  export async function prepare(): Promise<IAutoMoviePreparePhysicalGeometry.IQueries> {
    return preparePhysicalGeometryQueries.createNativePhysicalGeometryQueries();
  }
}
