import type { IAutoMovieResolvedPart } from "@automovie/interface";

/** One entry for each body with everything that any entry names, by number of the body. */
export function uniteUnknowns(
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): readonly IAutoMovieResolvedPart.IUnknown[] {
  const roots: Set<number> = new Set();
  const all: Map<number, Set<number>> = new Map();
  for (const { body, root, coordinates } of unknowns) {
    if (root) roots.add(body);
    const own: Set<number> = all.get(body) ?? new Set();
    all.set(body, own);
    for (const coordinate of coordinates) own.add(coordinate);
  }
  return [...all]
    .map(([body, own]): IAutoMovieResolvedPart.IUnknown => ({
      body,
      root: roots.has(body),
      coordinates: Int32Array.from(own).sort(),
    }))
    .sort((a, b) => a.body - b.body);
}
