import type { IAutoMoviePreparedSurface } from "@automovie/interface";

import { footprintContains } from "./footprintContains";

/*
 * Query membership in an already prepared surface footprint.
 */
export function preparedSurfaceContains(
  prepared: IAutoMoviePreparedSurface,
  x: number,
  z: number,
): boolean {
  return footprintContains(prepared.footprint, x, z);
}
