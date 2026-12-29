import type { IAutoMoviePlanarRegion, IAutoMovieVector3 } from "@automovie/interface";

import { segmentsMeet } from "../planar-outline/segmentsMeet";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";

/** Check every interval of the end section, including across a reentrant corner or hole. */
export function landingOnFloor(
  left: IAutoMovieVector3, right: IAutoMovieVector3, floor: readonly IAutoMoviePlanarRegion[],
): boolean {
  const a = { x: left.x, y: left.z };
  const b = { x: right.x, y: right.z };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return floor.some((region) => {
    if (!inPlanarRegion(a, region) || !inPlanarRegion(b, region)) return false;
    const marks = [0, 1];
    for (const ring of [region.outer, ...(region.holes ?? [])]) for (const [i, p] of ring.entries()) {
      const meeting = segmentsMeet(a, b, p, ring[(i + 1) % ring.length]!);
      if (meeting === "cross") return false;
      if (meeting === "touch") {
        const t = Math.abs(dx) > Math.abs(dy) ? (p.x - a.x) / dx : (p.y - a.y) / dy;
        if (t > 0 && t < 1) marks.push(t);
      }
    }
    marks.sort((u, v) => u - v);
    return marks.every((s, i) => {
      if (!i) return true;
      const t = (s + marks[i - 1]!) / 2;
      return inPlanarRegion({ x: a.x + t * dx, y: a.y + t * dy }, region);
    });
  });
}
