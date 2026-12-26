import type { IAutoMovieDrivenCurve } from "@automovie/interface";

import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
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
      // Detect overflow of either difference between finite keys of opposite signs.
      const half: boolean = overflowsBinary64(span);
      const lower: number = half ? start / 2 : start;
      const width: number = half ? source / 2 - lower : span;
      const blend: boolean = overflowsBinary64(change);
      return {
        source,
        read: (x: number): number => {
          if (x === source) return output;
          const t: number = ((half ? x / 2 : x) - lower) / width;
          return blend ? value * (1 - t) + output * t : value + change * t;
        },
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
