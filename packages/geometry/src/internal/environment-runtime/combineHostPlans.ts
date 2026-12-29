import type { IAutoMoviePlanarRegion, IAutoMovieVector2 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";

/**
 * On rectilinear hosts the order of the coordinates determines every intersection.
 * Preserve distinct stations closer than mesh welding distance by ranking them
 * before the Boolean operation and restoring the original coordinates afterwards.
 */
export function combineHostPlans(
  first: readonly IAutoMoviePlanarRegion[], second: readonly IAutoMoviePlanarRegion[],
  rule: Parameters<typeof combinePlanarRegions>[2],
): ReturnType<typeof combinePlanarRegions> {
  const xs = new Set<number>();
  const ys = new Set<number>();
  let reach = 0;
  for (const group of [first, second]) for (const { outer, holes } of group)
    for (const loop of [outer, ...holes ?? []]) for (const [i, p] of loop.entries()) {
      const q = loop[(i + 1) % loop.length]!;
      if (p.x !== q.x && p.y !== q.y) return combinePlanarRegions(first, second, rule);
      xs.add(p.x);
      ys.add(p.y);
      reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
    }
  const xx = [...xs].sort((a, b) => a - b);
  const yy = [...ys].sort((a, b) => a - b);
  const distance = weldDistance(reach);
  const close = (row: number[]) => row.some((p, i) => i > 0 && p - row[i - 1]! <= distance);
  if (!close(xx) && !close(yy)) return combinePlanarRegions(first, second, rule);
  const ix = new Map(xx.map((v, i) => [v, i]));
  const iy = new Map(yy.map((v, i) => [v, i]));
  const map = (regions: readonly IAutoMoviePlanarRegion[], point: (p: IAutoMovieVector2) => IAutoMovieVector2) =>
    regions.map(({ outer, holes }) => ({ outer: outer.map(point), holes: holes?.map((h) => h.map(point)) }));
  const rank = (p: IAutoMovieVector2) => ({ x: ix.get(p.x)!, y: iy.get(p.y)! });
  const clipped = combinePlanarRegions(map(first, rank), map(second, rank), rule);
  if (!clipped.value) return clipped;
  const value = map(clipped.value, (p) => ({ x: xx[p.x]!, y: yy[p.y]! }));
  return { ...clipped, value };
}
