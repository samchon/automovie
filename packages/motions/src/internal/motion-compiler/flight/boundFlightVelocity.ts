import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Bound relative velocities in order of increasing signed gap for t >= 0.
 * Return a second vector only when rounding can affect the normal component.
 */
export function boundFlightVelocity(
  velocity: IAutoMovieVector3,
  surface: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): readonly [IAutoMovieVector3, IAutoMovieVector3?] {
  const lower: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let upper: IAutoMovieVector3 | undefined;
  for (const axis of ["x", "y", "z"] as const) {
    const a: number = velocity[axis];
    const b: number = -surface[axis];
    const sum: number = a + b;
    lower[axis] = sum;
    if (upper !== undefined) upper[axis] = sum;
    if (normal[axis] === 0 || !Number.isFinite(sum)) continue;
    // FastTwoSum, Ogita, Rump and Oishi (2005), Algorithm 2.1.
    const error: number = Math.abs(a) >= Math.abs(b)
      ? b - (sum - a)
      : a - (sum - b);
    if (error === 0) continue;
    upper ??= { ...lower };
    const neighbour: number = AutoMovieCoreMath.adjacentFloat64(sum, error > 0);
    if ((normal[axis] > 0) === (error > 0)) upper[axis] = neighbour;
    else lower[axis] = neighbour;
  }
  return upper === undefined ? [lower] : [lower, upper];
}
