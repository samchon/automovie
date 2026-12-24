import type { IAutoMovieGeometryError } from "@automovie/interface";

import { refuseGeometry } from "./refuseGeometry";

/** Name what a returned result misses of its request. */
export function missGeometry(
  ...finding: Parameters<typeof refuseGeometry>
): IAutoMovieGeometryError {
  return refuseGeometry(...finding).errors[0]!;
}
