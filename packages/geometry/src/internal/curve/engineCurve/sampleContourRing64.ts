import {
  type AutoMovieVector3Tuple,
  type IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import type { IAutoMovieSampleContourRing64 } from "../../../geometry/curve/IAutoMovieSampleContourRing64";
import type { IContourTessellation64 } from "../../loft/engineContourLoftCurves64/IContourTessellation64";
import { tessellateContour64 } from "../../loft/engineContourLoftCurves64/tessellateContour64";

/**
 * Sample one closed polynomial contour ring.
 *
 * A refusal stays local: a failed curve keeps its name, period and first
 * endpoint.
 */
export function sampleContourRing64(
  curve: IAutoMovieCubicBezierCurve64,
  toleranceMm: number,
): IAutoMovieSampleContourRing64.IResult {
  const name: string = curve.name;
  try {
    const { knots, area, period }: IContourTessellation64 = tessellateContour64(
      curve,
      toleranceMm,
    );
    return {
      name,
      knots,
      period,
      // A ring with area also has no two neighbouring knots in one place.
      ...(area
        ? {}
        : {
            unsupported:
              "Generating closed curve has no noncollapsed two-dimensional sampled boundary",
          }),
    };
  } catch (failure: unknown) {
    const endpoint: Readonly<AutoMovieVector3Tuple> | undefined =
      curve.type === "cubicBezier" && curve.unit === "mm"
        ? curve.spans[0]?.[0]
        : undefined;
    const knots: IAutoMovieContourLoftCurves64.IKnot[] =
      endpoint !== undefined && endpoint.length === 3
        ? [{ p: [endpoint[0], endpoint[1], endpoint[2]], phase: 0 }]
        : [];
    return {
      name,
      knots,
      period: 0,
      unsupported: `Generating curve representation unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
    };
  }
}
