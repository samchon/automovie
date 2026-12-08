import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareAlong } from "./prepareAlong";

/**
 * The least-norm shares of points, summing to one, whose weighted centre lies
 * under a centre in plan (`shares` states the method); one point bears all.
 */
export function leastNorm(
  points: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): number[] {
  const n: number = points.length;
  if (n <= 1) return points.map((): number => 1);

  // About the points' mean, the force row is orthogonal to the moment
  // rows, and the equations keep their precision far from the origin.
  let mx: number = 0;
  let mz: number = 0;
  for (const p of points) {
    mx += p.x / n;
    mz += p.z / n;
  }
  let sxx: number = 0;
  let sxz: number = 0;
  let szz: number = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxz += (p.x - mx) * (p.z - mz);
    szz += (p.z - mz) ** 2;
  }
  const cx: number = centre.x - mx;
  const cz: number = centre.z - mz;
  const det: number = sxx * szz - sxz * sxz;
  const trace: number = sxx + szz;

  // Spread in plan: both moment balances.
  if (det > Number.EPSILON * trace * trace) {
    const lx: number = (szz * cx - sxz * cz) / det;
    const lz: number = (sxx * cz - sxz * cx) / det;
    return points.map(
      (p: IAutoMovieVector3): number =>
        1 / n + lx * (p.x - mx) + lz * (p.z - mz),
    );
  }

  // Collinear: the lever rule along the principal line; coincident: equal.
  if (trace <= 0) return points.map((): number => 1 / n);
  const along: (x: number, z: number) => number = prepareAlong(
    Math.atan2(2 * sxz, sxx - szz) / 2,
  );
  let sss: number = 0;
  for (const p of points) sss += along(p.x - mx, p.z - mz) ** 2;
  const ls: number = along(cx, cz) / sss;
  return points.map(
    (p: IAutoMovieVector3): number => 1 / n + ls * along(p.x - mx, p.z - mz),
  );
}
