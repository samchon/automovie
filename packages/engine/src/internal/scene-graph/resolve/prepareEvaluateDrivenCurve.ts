import { IAutoMovieDrivenCurve, IAutoMovieDrivenCurvePoint } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import { deferPreparation } from "./deferPreparation";

/** Prepare fixed driven keys and spans, deferring an invalid curve to use. */
export function prepareEvaluateDrivenCurve(
  curve: IAutoMovieDrivenCurve,
): (source: number | undefined) => number {
  const prepared = deferPreparation(() => {
    validateDrivenCurve(curve);
    const { points } = curve;
    const from = points[0]!.source;
    const initial = points[0]!.output;
    const final = points[points.length - 1]!.output;
    const spans = points.slice(1).map(({ source, output }, i) => {
      const before = points[i]!;
      const span = source - before.source;
      const change = output - before.output;
      const start = before.source;
      const value = before.output;
      return {
        source,
        read: (x: number) => value + change * ((x - start) / span),
      };
    });
    const next = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      spans.length,
      (i) => spans[i]!.source,
    );
    return (source: number | undefined): number => {
      const x = source ?? from;
      if (x <= from) return initial;
      if (Number.isNaN(x)) return final;
      return spans[next(x)]?.read(x) ?? final;
    };
  });
  return (source) => prepared()(source);
}

function validateDrivenCurve(curve: IAutoMovieDrivenCurve): void {
  if (curve.points.length === 0)
    throw new Error(
      "driven driver curve.points must contain at least one point",
    );

  let previousSource: number | null = null;
  for (let i: number = 0; i < curve.points.length; ++i) {
    const point: IAutoMovieDrivenCurvePoint = curve.points[i]!;
    if (previousSource !== null && point.source <= previousSource)
      throw new Error(
        `driven driver curve.points source values must be strictly increasing, but point ${i} was ${point.source} after ${previousSource}`,
      );
    previousSource = point.source;
  }
}
