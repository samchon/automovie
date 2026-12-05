import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The load shares of point supports under a borne centre: the least-norm
 * shares that sum to one with their weighted centre under the centre, `w =
 * A^T (A A^T)^+ b` for the rows (1, x, z) in plan. Collinear supports share
 * by the lever rule along their line, coincident ones equally. A support the
 * solution would have pull is dropped and the rest solved again, so every
 * share is a push.
 * Parameter points: The bearing points, world metres.
 * Parameter centre: The borne centre of mass, world metres.
 * Returns: One share per point, none negative, summing to one; none for no
 * point.
 */
export function humanCarriedCouplingLoadShares(
  points: readonly IAutoMovieVector3[],
  centre: IAutoMovieVector3,
): number[] {
  let active: number[] = points.map(
    (_: IAutoMovieVector3, i: number): number => i,
  );
  for (;;) {
    const w: number[] = leastNorm(
      active.map((i: number): IAutoMovieVector3 => points[i]!),
      centre,
    );
    let worst: number = -1;
    for (let k: number = 0; k < w.length; k++)
      if (w[k]! < 0 && (worst < 0 || w[k]! < w[worst]!)) worst = k;
    if (worst < 0) {
      const out: number[] = points.map((): number => 0);
      active.forEach((i: number, k: number): void => {
        out[i] = w[k]!;
      });
      return out;
    }
    active = active.filter((_: number, k: number): boolean => k !== worst);
  }
}

/**
 * The least-norm shares of points, summing to one, whose weighted centre lies
 * under a centre in plan (`shares` states the method); one point bears all.
 */
function leastNorm(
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

/**
 * A plan offset's part along the line at an angle, radians.
 */
function prepareAlong(angle: number): (x: number, z: number) => number {
  const ux: number = Math.cos(angle);
  const uz: number = Math.sin(angle);
  return (x: number, z: number): number => x * ux + z * uz;
}
