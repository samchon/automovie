import { IAutoMovieSurface } from "@automovie/interface";

import { prepareSurface } from "./prepareSurface";
import { preparedSurfaceContains } from "./preparedSurfaceContains";

/*
 * Query a surface's actual outer-and-hole footprint in the horizontal plane.
 */
export function surfaceContains(
  surface: IAutoMovieSurface,
  x: number,
  z: number,
): boolean {
  return preparedSurfaceContains(prepareSurface(surface), x, z);
}
