import type { IAutoMovieVector3 } from "@automovie/interface";

import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { dot, subtract } from "../vectors/vector3";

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
    const d: IAutoMovieVector3 = subtract(b, a);
    const m: IAutoMovieVector3 = subtract(a, centre);
    const A: number = dot(d, d);
    const C: number = dot(m, m) - squaredRadius;
    if (A === 0) return C <= 0 ? 0 : null; // a == b: point test
    const B: number = 2 * dot(m, d);
    const roots: readonly number[] = quadraticRoots(A, B, C);
    if (roots.length === 0) return null;
    const s1: number = Math.min(...roots); // entry
    const s2: number = Math.max(...roots); // exit
    if (s1 >= 0 && s1 <= 1) return s1; // enters within the segment
    if (s1 < 0 && s2 >= 0) return 0; // a is inside the sphere
    return null; // intersection lies off the segment
  };
}
