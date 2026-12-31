import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { combinePlanarRegions } from "./combinePlanarRegions";

/**
 * Cut openings out of one region: a wall and its windows, doors and niches.
 *
 * An opening may cross or lie on the edge of the region, and openings may touch
 * or overlap. Returns the parts that stand, each ready to extrude, and one
 * warning for each two openings that share an area. A shared edge or corner is
 * no overlap. Where a ring crosses itself or another one, the parts stand beside
 * its fault, and overlaps are not looked for.
 */
export function subtractPlanarRegions(
  region: IAutoMoviePlanarRegion,
  openings: readonly IAutoMoviePlanarRegion[],
): ReturnType<typeof combinePlanarRegions> {
  const cut: ReturnType<typeof combinePlanarRegions> = combinePlanarRegions(
    [region],
    openings,
    "difference",
  );
  if (!cut.success) return cut;
  if (openings.length < 2) return cut;
  const count: number = openings.length;
  const lefts: Float64Array = new Float64Array(count);
  const rights: Float64Array = new Float64Array(count);
  const bottoms: Float64Array = new Float64Array(count);
  const tops: Float64Array = new Float64Array(count);
  const order: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) {
    const outer = openings[i]!.outer;
    let left: number = Infinity;
    let right: number = -Infinity;
    let bottom: number = Infinity;
    let top: number = -Infinity;
    for (let k: number = 0; k < outer.length; ++k) {
      const p = outer[k]!;
      if (p.x < left) left = p.x;
      if (p.x > right) right = p.x;
      if (p.y < bottom) bottom = p.y;
      if (p.y > top) top = p.y;
    }
    lefts[i] = left;
    rights[i] = right;
    bottoms[i] = bottom;
    tops[i] = top;
    order[i] = i;
  }
  order.sort((a: number, b: number): number => lefts[a]! - lefts[b]! || a - b);

  // Sweep openings left-to-right so disjoint openings incur O(K log K) instead of O(K^2),
  // then evaluate overlapping candidates in exact (later, earlier) diagnostic order.
  const pairs: (readonly [later: number, earlier: number])[] = [];
  for (let rank: number = 0; rank < count; ++rank) {
    const i: number = order[rank]!;
    const rightI: number = rights[i]!;
    const bottomI: number = bottoms[i]!;
    const topI: number = tops[i]!;
    for (let next: number = rank + 1; next < count; ++next) {
      const j: number = order[next]!;
      if (lefts[j]! >= rightI) break;
      if (bottoms[j]! >= topI || bottomI >= tops[j]!) continue;
      pairs.push(i < j ? [j, i] : [i, j]);
    }
  }
  if (pairs.length > 1)
    pairs.sort((a, b): number => a[0] - b[0] || a[1] - b[1]);

  const warnings: IAutoMovieGeometryError[] = [];
  for (let p: number = 0; p < pairs.length; ++p) {
    const [later, earlier] = pairs[p]!;
    // All openings already passed input admission in the initial difference call.
    const shared: ReturnType<typeof combinePlanarRegions> =
      combinePlanarRegions([openings[earlier]!], [openings[later]!], "intersection", {
        skipInputAdmission: true,
      });
    // A shared area that cannot be bounded is an area too.
    const area: number | null = shared.success
      ? shared.value.reduce(
          (sum: number, part: IAutoMoviePlanarRegion): number =>
            sum + regionArea(part),
          0,
        )
      : null;
    if (area === 0) continue;
    warnings.push({
      domain: "geometry",
      kind: "mesh",
      severity: "warning",
      path: `$input.openings[${later}]`,
      value: { overlaps: earlier, area },
      expected: "Openings that share at most an edge or a corner.",
      reason: `Openings ${earlier} and ${later} overlap and are cut as one.`,
      fix: "Move or shrink one of the two, or leave them when one joined opening is meant.",
    });
  }
  return warnings.length === 0 ? cut : { ...cut, warnings };
}

/** Area of a region without its holes, in square metres. */
function regionArea({ outer, holes }: IAutoMoviePlanarRegion): number {
  return (holes ?? []).reduce(
    (rest: number, hole): number =>
      rest - Math.abs(measureDoubledPlanarArea(hole)) / 2,
    Math.abs(measureDoubledPlanarArea(outer)) / 2,
  );
}
