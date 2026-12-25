import type { IAutoMovieRigMaterial } from "@automovie/interface";

/** The friction that a row of either material states for the pair, or `undefined` without such a row. */
export function measuredFriction(
  a: IAutoMovieRigMaterial | undefined,
  b: IAutoMovieRigMaterial | undefined,
): number | undefined {
  return rowOf(a, b) ?? rowOf(b, a);
}

function rowOf(
  one: IAutoMovieRigMaterial | undefined,
  other: IAutoMovieRigMaterial | undefined,
): number | undefined {
  return one?.pairs?.find((pair): boolean => pair.with === other?.id)?.friction;
}
