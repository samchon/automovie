import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingDimension, IAutoMovieDrawingDimensionSpec, IAutoMovieDrawingFeatureResolution, IAutoMovieDrawingFrame, IAutoMovieDrawingPoint } from "@automovie/interface";

import { length as lengthVector3 } from "../vectors/vector3/length";
import { projectDrawingPoint } from "../drawing-projection/projectDrawingPoint";
import { resolveDrawingFeature } from "../drawing-feature/resolveDrawingFeature";
import { roundDrawingPoint } from "../drawing-rounding/roundDrawingPoint";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/*
 * Resolve both pinned features against the shared current design, propagating
 * the first stale reason with null endpoints/value. Otherwise round page
 * endpoints and measure either raw world distance or distance between those
 * rounded page points, then round the scalar result.
 *
 * Cost is both feature resolutions, which can place/weld/sort model geometry
 * despite shared part tessellation; only one new dimension record escapes and
 * no previous measurement is retained.
 */
export function dimensionOf(
  environment: IAutoMovieBuiltEnvironment,
  design: IAutoMovieDrawingDesignIndex,
  frame: IAutoMovieDrawingFrame,
  spec: IAutoMovieDrawingDimensionSpec,
): IAutoMovieDrawingDimension {
  const from: IAutoMovieDrawingFeatureResolution = resolveDrawingFeature(
    environment,
    spec.from,
    design,
  );
  const to: IAutoMovieDrawingFeatureResolution = resolveDrawingFeature(
    environment,
    spec.to,
    design,
  );
  if (from.status === "stale" || to.status === "stale")
    return {
      id: spec.id,
      measure: spec.measure,
      status: "stale",
      from: null,
      to: null,
      value: null,
      reason: from.status === "stale" ? from.reason : to.reason,
    };
  const pageFrom: IAutoMovieDrawingPoint = roundDrawingPoint(
    projectDrawingPoint(frame, from.point!),
  );
  const pageTo: IAutoMovieDrawingPoint = roundDrawingPoint(
    projectDrawingPoint(frame, to.point!),
  );
  return {
    id: spec.id,
    measure: spec.measure,
    status: "resolved",
    from: pageFrom,
    to: pageTo,
    value: roundDrawingScalar(
      spec.measure === "world"
        ? lengthVector3(
            subtractVector3(to.point!, from.point!),
          )
        : Math.hypot(pageTo.x - pageFrom.x, pageTo.y - pageFrom.y),
    ),
    reason: null,
  };
}
