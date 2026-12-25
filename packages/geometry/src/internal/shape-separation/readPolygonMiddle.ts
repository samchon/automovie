/**
 * The area centroid of a convex polygon, or the mean of its corners when it
 * has no area.
 *
 * A fan of triangles weighs each centroid by its own area, so a sliver still
 * gives a point inside it.
 *
 * @param corners Two coordinates a corner, in either order around.
 * @param out Receives the two coordinates.
 * @returns The area.
 */
export function readPolygonMiddle(
  corners: Float64Array,
  size: number,
  out: Float64Array,
): number {
  const u: number = corners[0]!, v: number = corners[1]!;
  let total: number = 0, sumU: number = 0, sumV: number = 0, meanU: number = 0, meanV: number = 0;
  for (let i: number = 2; i < 2 * size; i += 2) {
    const au: number = corners[i]! - u, av: number = corners[i + 1]! - v;
    meanU += au;
    meanV += av;
    if (i + 2 === 2 * size) break;
    const bu: number = corners[i + 2]! - u, bv: number = corners[i + 3]! - v;
    const area: number = Math.abs(au * bv - av * bu);
    total += area;
    sumU += area * (au + bu) / 3;
    sumV += area * (av + bv) / 3;
  }
  out[0] = u + (total > 0 ? sumU / total : meanU / size);
  out[1] = v + (total > 0 ? sumV / total : meanV / size);
  return total / 2;
}
