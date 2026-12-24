import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IStated } from "./IStated";

/**
 * Tell which freedoms some bases state.
 *
 * A coordinate that any key of a base names is stated over the whole time of that base,
 * because the base gives it a value between its keys too.
 */
export function statedBy(
  staging: IAutoMovieResolvedStaging,
  bases: readonly number[],
): IStated {
  const roots: Set<number> = new Set();
  const coordinates: Map<number, Set<number>> = new Map();
  for (const number of bases) {
    const { statement, bodies, coordinates: uses } = staging.statements[number]!;
    if (statement.type !== "base") continue;
    const body: number = bodies[0]!;
    if (statement.root !== undefined) roots.add(body);
    const named: Set<number> = coordinates.get(body) ?? new Set();
    coordinates.set(body, named);
    // The values of the keys are the first coordinates that a base names.
    const count: number = statement.keys.reduce(
      (sum, key) => sum + key.values.length,
      0,
    );
    for (const use of uses.slice(0, count))
      for (
      const coordinate of
      use.coordinates
    )
      named.add(coordinate);
  }
  return (body, freedom) => (freedom === "root"
    ? roots.has(body)
    : (coordinates.get(body)?.has(freedom) ?? false));
}
