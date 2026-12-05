import { type AutoMovieVector3Tuple, type IAutoMovieContourLoftCurves64, type IAutoMovieSplitContourLeaf64 } from "@automovie/interface";
import { AutoMovieEngineBernsteinSubdivision64 } from "../../../geometry/AutoMovieEngineBernsteinSubdivision64";
import { AutoMovieEngineContourLoftCurves64 } from "../../../geometry/AutoMovieEngineContourLoftCurves64";
import { AutoMovieEngineCurveMath64 } from "../../../geometry/AutoMovieEngineCurveMath64";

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
  if (phase <= source.start || phase >= source.end)
    throw new Error("A source slit needs a strict interior generating phase");
  const parameter: number =
    (phase - source.start) / (source.end - source.start);
  if (parameter <= 0 || parameter >= 1)
    throw new Error("Interior source slit parameter is not representable");
  const halves: [AutoMovieVector3Tuple[], AutoMovieVector3Tuple[]] = AutoMovieEngineBernsteinSubdivision64.split(
    AutoMovieEngineContourLoftCurves64.controls(source),
    parameter,
  );
  const depth: number = source.depth + 1;
  const before: IAutoMovieContourLoftCurves64.ILeaf[] = AutoMovieEngineContourLoftCurves64.partition(
    { net: halves[0], start: source.start, end: phase, depth },
    toleranceMm,
  );
  const after: IAutoMovieContourLoftCurves64.ILeaf[] = AutoMovieEngineContourLoftCurves64.partition(
    { net: halves[1], start: phase, end: source.end, depth },
    toleranceMm,
  );
  return {
    point: AutoMovieEngineCurveMath64.clone(halves[0][3]),
    before,
    after,
  };
}
