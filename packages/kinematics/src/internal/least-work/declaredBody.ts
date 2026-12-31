import type { IAutoMovieResolvedBody } from "@automovie/interface";

import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";

/** Strip the request's solid readers before comparing or retaining the rig as data. */
export function declaredBody(
  body: IAutoMovieResolvedBody & AutoMovieKinematicsSurfacePreparing.ISurfaces,
): IAutoMovieResolvedBody {
  if (!("lines" in body || "gaps" in body)) return body;
  const { lines: _lines, gaps: _gaps, ...declared } = body;
  return declared;
}
