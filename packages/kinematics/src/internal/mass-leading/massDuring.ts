import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
} from "@automovie/interface";

/**
 * Find the record that tells how the common mass of a body moves at a second, or `null`.
 *
 * @param masses Records in order of time.
 * @param body Number of the body whose root follows the mass.
 */
export function massDuring(
  masses: readonly IAutoMovieResolvedMass[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieResolvedMass | null {
  const holding: readonly IAutoMovieResolvedMass[] = masses.filter(
    ({ bodies, interval: { start, end } }) => bodies.includes(body) && start <= second && second <= end,
  );
  return (side === "left" ? holding[0] : holding.at(-1)) ?? null;
}
