import type { IAutoMovieResolvedPart } from "@automovie/interface";

/**
 * Write roots and coordinates as numbers.
 *
 * @param roots Number of the root of each body.
 */
export function unknownNumbers(unknowns: readonly IAutoMovieResolvedPart.IUnknown[], roots: Int32Array): number[] {
  return unknowns.flatMap(({ body, root, coordinates }): number[] => [
    ...(root ? [roots[body]!] : []),
    ...Array.from(coordinates, (coordinate: number): number => roots[body]! + 1 + coordinate),
  ]);
}
