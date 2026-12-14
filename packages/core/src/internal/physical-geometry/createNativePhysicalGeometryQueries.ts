import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

/** Give the branded provider the plain prototype and own methods of a query result. */
export function createNativePhysicalGeometryQueries(): IAutoMoviePreparePhysicalGeometry.IQueries {
  const geometry: NativePhysicalGeometryQueries = new NativePhysicalGeometryQueries();
  Object.setPrototypeOf(geometry, Object.prototype);
  return geometry;
}
