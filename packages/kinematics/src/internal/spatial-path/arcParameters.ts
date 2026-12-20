import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathSpan } from "./IPathSpan";
import { spanDerivative } from "./spanDerivative";
import { spanPoint } from "./spanPoint";

// libOpenDRIVE 8ec8705d include/libodr/CubicBezier.hpp:84-102,180-228,
// Utils.hpp:101-119. Split each cubic piece into two quadratic approximants.
// Use its metre lookup tolerance for chord interpolation only, never as a
// safety margin or a bound on the total length error.
export function arcParameters(span: IPathSpan): readonly number[] | null {
  const tolerance: number = 1e-3;
  const third: number = V.length(span.cubic);
  if (!third && !V.length(span.quadratic)) return [0, 1];
  const pieces: number = Math.max(1, Math.ceil(Math.cbrt(third / (27 * tolerance))));
  if (!Number.isSafeInteger(pieces) || pieces * 2 >= 2 ** 32) return null;
  const knots: number[] = [0];
  function append(a: IAutoMovieVector3, b: IAutoMovieVector3, c: IAutoMovieVector3,
    start: number, end: number): boolean {
    const bend: number = V.length(V.add(V.subtract(a, b), V.subtract(c, b)));
    const count: number = Math.max(1, Math.ceil(Math.sqrt(bend / (2 * tolerance))));
    if (!Number.isSafeInteger(count) || knots.length + count >= 2 ** 32) return false;
    for (let j: number = 1; j < count; j++) knots.push(start + (end - start) * (j / count));
    knots.push(end);
    return true;
  }
  for (let i: number = 0; i < pieces; i++) {
    const low: number = i / pieces;
    const high: number = (i + 1) / pieces;
    const mid: number = (low + high) / 2;
    const a: IAutoMovieVector3 = spanPoint(span, low);
    const b: IAutoMovieVector3 = spanPoint(span, high);
    const u: IAutoMovieVector3 = V.add(a, V.scale(spanDerivative(span, low), (high - low) / 4));
    const v: IAutoMovieVector3 = V.add(b, V.scale(spanDerivative(span, high), (low - high) / 4));
    const centre: IAutoMovieVector3 = V.scale(V.add(u, v), 0.5);
    if (!append(a, u, centre, low, mid) || !append(centre, v, b, mid, high)) return null;
  }
  return knots;
}
