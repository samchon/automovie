import type { IAutoMoviePlanarRegion, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import type { buildingWalls } from "./buildingWalls";

/** Keep offset corners for the wall faces, but remove overlapping strips from the usable plan. */
export function buildingFloor(
  plan: ReturnType<typeof buildingWalls>, room: string, rings: IAutoMovieVector3[][],
  tell: (reason: string) => void,
) {
  type V = IAutoMovieVector3;
  const flat = (p: V): IAutoMovieVector2 => ({ x: p.x, y: p.z });
  const region = (rows: V[][]): IAutoMoviePlanarRegion => ({
    outer: rows[0]!.map(flat), holes: rows.slice(1).map((ring) => ring.map(flat)),
  });
  const inner = rings.map((ring) => plan.inset(room, ring));
  const moved = region(inner.map((ring) => ring.filter((p, i) => p !== ring[(i + 1) % ring.length])));
  const reversed = inner.some((ring, k) => ring.some((p, i) => {
    const j = (i + 1) % ring.length;
    const q = ring[j]!;
    const a = rings[k]![i]!;
    const b = rings[k]![j]!;
    return p !== q && (q.x - p.x) * (b.x - a.x) + (q.z - p.z) * (b.z - a.z) <= 0;
  }));
  const original = region(rings);
  if (!reversed && !planarRegionFailure(moved, room))
    return { inner, original, clear: [moved] };
  const strips: IAutoMoviePlanarRegion[] = [];
  for (const [k, ring] of rings.entries()) for (const [i, a] of ring.entries()) {
    const j = (i + 1) % ring.length;
    const b = ring[j]!;
    const u = inner[k]![i]!;
    const v = inner[k]![j]!;
    // A strip that folds across itself is the union of the two triangles, not their parity.
    for (const outer of [[a, b, u], [u, b, v]]) {
      const strip = { outer: outer.map(flat) };
      if (!planarRegionFailure(strip, room)) strips.push(strip);
    }
  }
  const rest = combinePlanarRegions([original], strips, "difference");
  if (!rest.success) tell(rest.errors[0]!.reason);
  if (reversed || rest.value?.length !== 1) tell("Walls meet across the floor of " + room);
  return { inner, original, clear: rest.value ?? [] };
}
