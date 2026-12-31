import type { IPlacedContactPart } from "./IPlacedContactPart";
import { boxGap2 } from "./boxGap2";

/*
 * The share of `part`'s area whose triangle centroids `other` holds inside, in
 * [0, 1]. Inside and whole areas are summed in the same triangle order, so a
 * part every centroid of which is inside gives exactly 1. A part without area
 * has no share inside anything and gives 0.
 *
 * A centroid far from `other` is decided without its winding query by an exact
 * bound. A triangle of area `a` whose every point lies at least `d` from the
 * centroid subtends a solid angle of at most `a / d^2`, so a centroid at least
 * `D` from `other`'s box sees a winding number of at most `A / (4 pi D^2)`, `A`
 * being `other`'s whole area. Where that bound is below 0.5 the centroid cannot
 * be inside, which is the answer the query would give; the bound decides a
 * whole pair at once when it holds for the two boxes.
 */
export function share(
  part: IPlacedContactPart,
  other: IPlacedContactPart,
): number {
  if (part.area === 0) return 0;

  // A winding number of 0.5 needs D^2 < A / (2 pi): beyond, no point is inside.
  const reach2: number = other.area / (2 * Math.PI);
  if (boxGap2(part.low, part.high, other.low, other.high) > reach2) return 0;
  const olx: number = other.low[0]!;
  const oly: number = other.low[1]!;
  const olz: number = other.low[2]!;
  const ohx: number = other.high[0]!;
  const ohy: number = other.high[1]!;
  const ohz: number = other.high[2]!;
  const centroids: number[][] = part.centroids;
  const areas: number[] = part.areas;
  let inside: number = 0;
  for (let triangle: number = 0; triangle < centroids.length; ++triangle) {
    const centroid: number[] = centroids[triangle]!;
    const cx: number = centroid[0]!;
    const cy: number = centroid[1]!;
    const cz: number = centroid[2]!;
    const dx: number = Math.max(0, cx - ohx, olx - cx);
    const dy: number = Math.max(0, cy - ohy, oly - cy);
    const dz: number = Math.max(0, cz - ohz, olz - cz);
    if (dx * dx + dy * dy + dz * dz > reach2) continue;
    if (other.winding(centroid).inside) inside += areas[triangle]!;
  }
  return inside / part.area;
}
