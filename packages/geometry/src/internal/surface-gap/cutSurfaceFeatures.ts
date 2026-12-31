/**
 * Cut one convex polygon by another, and tell for each side of what is left whose it was.
 *
 * Both run counter-clockwise, two numbers a corner (Sutherland and Hodgman 1974).
 *
 * @reference [Sutherland & Hodgman, Reentrant Polygon Clipping, Commun. ACM 17(1):32-42 (1974)](https://doi.org/10.1145/360767.360802)
 * @returns The corners, and for the side that starts at each one 0 for the first polygon or 1 for the second.
 */
export function cutSurfaceFeatures(
  first: ArrayLike<number>,
  second: ArrayLike<number>,
): { readonly points: number[]; readonly owners: number[] } {
  let points: number[] = Array.from(first);
  let owners: number[] = new Array<number>(points.length / 2).fill(0);
  for (let i: number = 0; i < second.length && points.length > 0; i += 2) {
    const j: number = i + 2 < second.length ? i + 2 : 0;
    const au: number = second[i]!, av: number = second[i + 1]!;
    const du: number = second[j]! - au, dv: number = second[j + 1]! - av;
    const kept: number[] = [], names: number[] = [];
    for (let k: number = 0; k < points.length; k += 2) {
      const n: number = k + 2 < points.length ? k + 2 : 0;
      const pu: number = points[k]!, pv: number = points[k + 1]!;
      const qu: number = points[n]!, qv: number = points[n + 1]!;
      const here: number = du * (pv - av) - dv * (pu - au);
      const next: number = du * (qv - av) - dv * (qu - au);
      const owner: number = owners[k / 2]!;
      if (here >= 0) {
        kept.push(pu, pv);
        // The side that leaves a corner on the cut runs along the cut.
        names.push(here === 0 && next < 0 ? 1 : owner);
      }
      if ((here > 0 && next < 0) || (here < 0 && next > 0)) {
        const share: number = here / (here - next);
        kept.push(pu + share * (qu - pu), pv + share * (qv - pv));
        names.push(here > 0 ? 1 : owner);
      }
    }
    points = kept;
    owners = names;
  }
  return { points, owners };
}
