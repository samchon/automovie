import type { IAutoMovieResolvedPart } from "@automovie/interface";

/**
 * Write numbers of unknowns as the root and the coordinates of each body.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function listUnknowns(
  roots: Int32Array,
  unknowns: Iterable<number>,
): readonly IAutoMovieResolvedPart.IUnknown[] {
  const sorted: readonly number[] = Array.from(unknowns).sort(
    (a: number, b: number): number => a - b,
  );
  const listed: IAutoMovieResolvedPart.IUnknown[] = [];
  let next: number = 0;
  for (let body: number = 0; next < sorted.length; ++body) {
    const first: number = next;
    while (next < sorted.length && sorted[next]! < roots[body + 1]!) ++next;
    if (first === next) continue;
    const root: boolean = sorted[first] === roots[body];
    listed.push({
      body,
      root,
      coordinates: Int32Array.from(
        sorted.slice(root ? first + 1 : first, next),
        (unknown: number): number => unknown - roots[body]! - 1,
      ),
    });
  }
  return listed;
}
