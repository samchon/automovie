import { type AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import type { IAutoMovieSplitContourLeaf64 } from "../../../geometry/curve/IAutoMovieSplitContourLeaf64";
import { AutoMovieGeometryContourLoftCurves64 } from "../../../geometry/loft/AutoMovieGeometryContourLoftCurves64";
import { clone as clone64 } from "../engineCurveMath64/clone";

/**
 * Split a source restriction at an interior phase.
 *
 * Both children are repartitioned under the same chord bound.
 */
export function splitContourLeaf64(
  source: IAutoMovieContourLoftCurves64.ILeaf,
  phase: number,
  toleranceMm: number,
): IAutoMovieSplitContourLeaf64.IResult {
  if (!Number.isFinite(phase) || phase <= source.start || phase >= source.end)
    throw new Error("A source slit needs a strict interior generating phase");
  const parameter: number =
    (phase - source.start) / (source.end - source.start);
  if (parameter <= 0 || parameter >= 1)
    throw new Error("Interior source slit parameter is not representable");
  const halves: [AutoMovieVector3Tuple[], AutoMovieVector3Tuple[]] = AutoMovieGeometryBernsteinSubdivision64.split(
    AutoMovieGeometryContourLoftCurves64.controls(source),
    parameter,
  );
  const depth: number = source.depth + 1;
  const before: IAutoMovieContourLoftCurves64.ILeaf[] = AutoMovieGeometryContourLoftCurves64.partition(
    { net: halves[0], start: source.start, end: phase, depth },
    toleranceMm,
  );
  const after: IAutoMovieContourLoftCurves64.ILeaf[] = AutoMovieGeometryContourLoftCurves64.partition(
    { net: halves[1], start: phase, end: source.end, depth },
    toleranceMm,
  );
  return {
    point: clone64(halves[0][3]),
    before,
    after,
  };
}
