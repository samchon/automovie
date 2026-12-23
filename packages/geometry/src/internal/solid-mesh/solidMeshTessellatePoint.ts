import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/** Read one source position, preferring the D0 point reader when available. */
export function solidMeshTessellatePoint(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  return solidSurfacePoint(surface, u, v);
}
