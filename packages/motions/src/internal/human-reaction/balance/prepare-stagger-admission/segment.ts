import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * The distance between the closest points of two segments (Ericson 2005,
 * section 5.1.9).
 */
export function segment(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  r: IAutoMovieVector3,
  s: IAutoMovieVector3,
): number {
  const d1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(q, p);
  const d2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(s, r);
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, r);
  const a: number = AutoMovieEngineVector3.dot(d1, d1);
  const e: number = AutoMovieEngineVector3.dot(d2, d2);
  const f: number = AutoMovieEngineVector3.dot(d2, w);
  const c: number = AutoMovieEngineVector3.dot(d1, w);
  const b: number = AutoMovieEngineVector3.dot(d1, d2);
  const denom: number = a * e - b * b;
  let u: number =
    a > 1e-12 && denom > 1e-12
      ? Math.min(1, Math.max(0, (b * f - c * e) / denom))
      : 0;
  let v: number = e > 1e-12 ? (b * u + f) / e : 0;
  if (v < 0) {
    v = 0;
    u = a > 1e-12 ? Math.min(1, Math.max(0, -c / a)) : 0;
  } else if (v > 1) {
    v = 1;
    u = a > 1e-12 ? Math.min(1, Math.max(0, (b - c) / a)) : 0;
  }
  return AutoMovieEngineVector3.distance(
    AutoMovieEngineVector3.add(p, AutoMovieEngineVector3.scale(d1, u)),
    AutoMovieEngineVector3.add(r, AutoMovieEngineVector3.scale(d2, v)),
  );
}
