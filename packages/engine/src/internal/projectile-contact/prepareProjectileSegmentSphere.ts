import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Bind the sphere once while retaining radius refusal at the first segment. */
export function prepareProjectileSegmentSphere(
  centre: IAutoMovieVector3,
  radius: number,
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number | null {
  if (radius <= 0)
    return (): never => {
    throw new RangeError(
      `segment sphere radius must be > 0, but was ${radius}`,
    );
  };
  const squaredRadius: number = radius * radius;
  return (a, b): number | null => {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
    const m: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a, centre);
    const A: number = AutoMovieEngineVector3.dot(d, d);
    const C: number = AutoMovieEngineVector3.dot(m, m) - squaredRadius;
    if (A === 0) return C <= 0 ? 0 : null; // a == b: point test
    const B: number = 2 * AutoMovieEngineVector3.dot(m, d);
    const disc: number = B * B - 4 * A * C;
    if (disc < 0) return null;
    const root: number = Math.sqrt(disc);
    const s1: number = (-B - root) / (2 * A); // entry
    const s2: number = (-B + root) / (2 * A); // exit
    if (s1 >= 0 && s1 <= 1) return s1; // enters within the segment
    if (s1 < 0 && s2 >= 0) return 0; // a is inside the sphere
    return null; // intersection lies off the segment
  };
}
