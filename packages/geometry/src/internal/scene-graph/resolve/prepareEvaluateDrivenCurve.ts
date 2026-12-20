import type { IAutoMovieDrivenCurve } from "@automovie/interface";

import { prepareFirstAtOrAfter } from "../../keyframes/keyframeSearch";
import { deferPreparation } from "./deferPreparation";
import { drivenCurveFindings } from "./drivenCurveFindings";

/** Prepare fixed driven keys and spans, deferring an invalid curve to use. */
export function prepareEvaluateDrivenCurve(
  curve: IAutoMovieDrivenCurve,
): (source: number | undefined) => number {
  const prepared = deferPreparation(() => {
    const [first] = drivenCurveFindings(curve, "$input.curve");
    if (first !== undefined) throw new Error(first.reason);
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
    const next = prepareFirstAtOrAfter(spans.length, (i) => spans[i]!.source);
    return (source: number | undefined): number => {
      const x = source ?? from;
      if (x <= from) return initial;
      return spans[next(x)]?.read(x) ?? final;
    };
  });
  return (source) => prepared()(source);
}
