import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { NativePhysicalGeometryQueries } from "./NativePhysicalGeometryQueries";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;

/** Give the branded provider the plain prototype and own methods of a query result. */
export function createNativePhysicalGeometryQueries(): Queries {
  const geometry = new NativePhysicalGeometryQueries();
  Object.setPrototypeOf(geometry, Object.prototype);
  return geometry;
}
