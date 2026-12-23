import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../physics/collision/AutoMovieGeometryPhysicalShapeRay";

/* The link-local bounds and first ray contact retained by the plan's reader. */
export interface ISegmentColliders extends IAutoMoviePhysicalShapeBounds.IResult {
  cast: AutoMovieGeometryPhysicalShapeRay.Cast;
}
