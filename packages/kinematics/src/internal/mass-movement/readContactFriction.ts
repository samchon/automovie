import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * Give the coefficient of friction between two materials, or `null` where they do not
 * state it.
 *
 * A row that one of them has for the other counts first, then the mean of both.
 */
export function readContactFriction(
  a: IAutoMovieRigMaterial | undefined,
  b: IAutoMovieRigMaterial | undefined,
): number | null {
  if (!a || !b) return null;
  const row = (one: IAutoMovieRigMaterial, other: IAutoMovieRigMaterial): number | undefined =>
    one.pairs?.find((pair) => pair.with === other.id && pair.friction !== undefined)?.friction;
  const paired: number | undefined = row(a, b) ?? row(b, a);
  if (paired !== undefined) return paired;
  return a.friction === undefined || b.friction === undefined ? null : (a.friction + b.friction) / 2;
}
