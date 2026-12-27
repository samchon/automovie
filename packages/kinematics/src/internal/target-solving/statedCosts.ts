import type { IAutoMovieResolvedCoordinateUse, IAutoMovieResolvedStaging } from "@automovie/interface";

/** Costs that the bases of a body state for its coordinates. */
export function statedCosts(
  staging: IAutoMovieResolvedStaging,
  bases: readonly number[],
  body: number,
): ReadonlyMap<number, number> {
  const costs: Map<number, number> = new Map();
  for (const number of bases) {
    const { statement, bodies, coordinates } = staging.statements[number]!;
    if (statement.type !== "base" || bodies[0] !== body) continue;
    const stated = statement.correction?.costs ?? [];
    // The costs are the last coordinates that a base names.
    const uses: readonly IAutoMovieResolvedCoordinateUse[] = coordinates.slice(
      coordinates.length - stated.length,
    );
    stated.forEach(({ cost }, index): void => {
      for (const coordinate of uses[index]!.coordinates)
        costs.set(coordinate, cost);
    });
  }
  return costs;
}
