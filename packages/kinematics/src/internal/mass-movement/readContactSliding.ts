import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * Give the coefficient of friction in motion between two materials, or `null` where nobody
 * states any friction.
 *
 * A measured row of the pair counts first, stated by either side, and in it the friction at rest
 * where it states no other. Else it is the mean of what both have against themselves, where a side
 * without a number for motion gives the one at rest. Where one side alone states a number, that
 * one counts.
 */
export function readContactSliding(
  a: IAutoMovieRigMaterial | undefined,
  b: IAutoMovieRigMaterial | undefined,
): number | null {
  const row = (
    one: IAutoMovieRigMaterial | undefined,
    other: IAutoMovieRigMaterial | undefined,
  ): number | undefined => {
    const pair = one?.pairs?.find((found) => found.with === other?.id);
    return pair?.sliding ?? pair?.friction;
  };
  const measured: number | undefined = row(a, b) ?? row(b, a);
  if (measured !== undefined) return measured;
  const own: readonly number[] = [a, b].flatMap(
    (one) => one?.sliding ?? one?.friction ?? [],
  );
  return own.length
    ? own.reduce((sum, one) => sum + one, 0) / own.length
    : null;
}
