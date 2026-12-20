import type { IAutoMovieEnvironmentPlanting, IAutoMovieRandom, IAutoMovieVector3 } from "@automovie/interface";

import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { samplePoissonDisk } from "./samplePoissonDisk";

/**
 * Keep the parcel's sampled sites independent of which stems fit. Rank sites
 * before testing them so a small requested count only pays for the needed
 * clearance and ground evaluations. A site's draw index survives rejection.
 */
export function plantingPoints(
  area: IAutoMovieEnvironmentPlanting["area"], spacing: number, random: IAutoMovieRandom,
  accept: (point: IAutoMovieVector3, index: number) => boolean, count?: number,
): IAutoMovieVector3[] {
  if (!(spacing > 0 && Number.isFinite(spacing))) throw new RangeError("A planting needs a positive spacing");
  let x: number, z: number, width: number, depth: number;
  let inside: (point: IAutoMovieVector3) => boolean;
  if (area.type === "disk") {
    const { center, radius } = area;
    if (!(radius > 0)) throw new RangeError("A planting disk needs a positive radius");
    x = center.x - radius;
    z = center.z - radius;
    width = 2 * radius;
    depth = width;
    inside = (p) => Math.hypot(p.x - center.x, p.z - center.z) <= radius;
  } else {
    const { boundary, holes } = environmentOutline(area, environmentFrame());
    const contains = prepareSurfaceContainsPoint(boundary);
    const voids = holes.map((h) => prepareSurfaceContainsPoint(h));
    inside = (p) => contains(p) && !voids.some((test) => test(p));
    x = Infinity;
    z = Infinity;
    let right = -Infinity, back = -Infinity;
    for (const point of boundary) {
      x = Math.min(x, point.x);
      z = Math.min(z, point.z);
      right = Math.max(right, point.x);
      back = Math.max(back, point.z);
    }
    width = right - x;
    depth = back - z;
  }
  if (!(width > 0 && depth > 0)) throw new RangeError("A planting needs a nonempty area");
  const sites = samplePoissonDisk(width, depth, spacing, random.stream("places"));
  const order = random.stream("order");
  const ranked = sites.map((_, index) => ({ index, key: order.uint32(index) }));
  ranked.sort((a, b) => a.key - b.key || a.index - b.index);
  const selected: IAutoMovieVector3[] = [];
  for (const { index } of ranked) {
    const site = sites[index]!;
    const point = { x: x + site.x, y: 0, z: z + site.y };
    if (!inside(point) || !accept(point, index)) continue;
    selected.push(point);
    if (selected.length > 100_000) throw new RangeError("A planting exceeds one hundred thousand instances");
    if (selected.length === count) break;
  }
  return selected;
}
