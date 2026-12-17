import type { IAutoMoviePatternPoint } from "@automovie/interface";

import type { IPatternSpan } from "./IPatternSpan";

/*
 * The extent of a non-empty outline on both face-local axes.
 */
export function spanOf(
  polygon: readonly IAutoMoviePatternPoint[],
): IPatternSpan {
  const span: IPatternSpan = {
    minU: Infinity,
    maxU: -Infinity,
    minV: Infinity,
    maxV: -Infinity,
  };
  for (const point of polygon) {
    span.minU = Math.min(span.minU, point.u);
    span.maxU = Math.max(span.maxU, point.u);
    span.minV = Math.min(span.minV, point.v);
    span.maxV = Math.max(span.maxV, point.v);
  }
  return span;
}
