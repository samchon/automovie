import type { IAutoMovieResolvedPart } from "@automovie/interface";

/**
 * Write numbers of unknowns as the root and the coordinates of each body.
 *
 * @param unknowns The numbers to list. Already sorted typed rows are used in place.
 * @param roots The numbering, by `numberUnknowns`.
 */
export function listUnknowns(
  roots: Int32Array,
  unknowns: Iterable<number>,
): readonly IAutoMovieResolvedPart.IUnknown[] {
  const sorted: readonly number[] | Int32Array = unknowns instanceof Int32Array &&
    unknowns.every((value, index) => index === 0 || value >= unknowns[index - 1]!) ? unknowns : Array.from(unknowns).sort(
    (a: number, b: number): number => a - b,
  );
  const listed: IAutoMovieResolvedPart.IUnknown[] = [];
  let next: number = 0;
  for (
    let body: number = 0;
    body + 1 < roots.length && next < sorted.length;
    ++body
  ) {
    // Sparse requests often start at a late body. Skip the entire unused prefix.
    if (sorted[next]! >= roots[body + 1]!) {
      let end = roots.length - 1;
      while (body + 1 < end) {
        const middle = Math.floor((body + end) / 2);
        if (roots[middle]! > sorted[next]!) end = middle;
        else body = middle;
      }
    }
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
