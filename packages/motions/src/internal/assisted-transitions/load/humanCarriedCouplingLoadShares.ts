import type { IAutoMovieVector3 } from "@automovie/interface";

import { leastNorm } from "./human-carried-coupling-load-shares/leastNorm";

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
