import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/**
 * The coordinates that the keys of a base or of a statement of keys name, each once.
 *
 * They stand before every other coordinate that such a statement names.
 */
export function keyedCoordinates(
  { coordinates, statement }: IAutoMovieResolvedStatement,
): readonly number[] {
  if (statement.type !== "base" && statement.type !== "keys") return [];
  const named: number = statement.keys.reduce(
    (sum, { values }) => sum + values.length,
    0,
  );
  return [
    ...new Set(coordinates.slice(0, named).flatMap((use) => [...use.coordinates])),
  ];
}
