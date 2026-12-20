import type { IAutoMovieEnvironmentPlanting, IAutoMovieRandom, IAutoMovieVector3 } from "@automovie/interface";

import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { planPieces } from "./planPieces";

// geometry-central d30963c14a74365a5de5501fcf1d231e9152e235
// src/surface/poisson_disk_sampler.cpp:181-235, include/geometrycentral/surface/poisson_disk_sampler.h:12,
// test/src/poisson_disk_sampler_test.cpp:40-54. The metric here is on the horizontal plan.
export function plantingPoints(
  area: IAutoMovieEnvironmentPlanting["area"], spacing: number, random: IAutoMovieRandom,
  accept: (point: IAutoMovieVector3) => boolean, count?: number,
): IAutoMovieVector3[] {
  type V = IAutoMovieVector3;
  if (!(spacing > 0 && Number.isFinite(spacing))) throw new RangeError("A planting needs a positive spacing");
  const starts: V[] = [];
  let inside: (point: V) => boolean;
  if (area.type === "disk") {
    const { center, radius } = area;
    if (!(radius > 0)) throw new RangeError("A planting disk needs a positive radius");
    inside = (p) => Math.hypot(p.x - center.x, p.z - center.z) <= radius;
    starts.push({ ...center, y: 0 });
  } else {
    const { boundary, holes } = environmentOutline(area, environmentFrame());
    const contains = prepareSurfaceContainsPoint(boundary);
    const voids = holes.map((h) => prepareSurfaceContainsPoint(h));
    inside = (p) => contains(p) && !voids.some((test) => test(p));
    for (const piece of planPieces(boundary, holes))
      for (let i = 2; i < piece.length; ++i) {
        const a = piece[0]!;
        const b = piece[i - 1]!;
        const c = piece[i]!;
        starts.push({ x: (a.x + b.x + c.x) / 3, y: 0, z: (a.z + b.z + c.z) / 3 });
      }
  }
  const active: V[] = [];
  const points: V[] = [];
  const grid = new Map<string, V[]>();
  const side = spacing / Math.SQRT2;
  let draw = 0;
  for (const start of starts) {
    if (points.length === count) break;
    add(start);
    while (active.length && points.length !== count) {
      const i = Math.floor(random.float(draw++) * active.length);
      const origin = active[i]!;
      let found = false;
      for (let j = 0; j < 30; ++j) {
        const angle = 2 * Math.PI * random.float(draw++);
        const r = spacing * (1 + random.float(draw++));
        if (add({ x: origin.x + r * Math.cos(angle), y: 0, z: origin.z + r * Math.sin(angle) })) {
          found = true;
          break;
        }
      }
      if (!found) {
        active[i] = active.at(-1)!;
        active.pop();
      }
    }
  }
  return points;

  function add(p: V): boolean {
    if (!inside(p)) return false;
    const u = Math.floor(p.x / side);
    const v = Math.floor(p.z / side);
    if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v)) throw new RangeError("Unrepresentable planting grid");
    for (let i = -2; i <= 2; ++i) for (let j = -2; j <= 2; ++j)
      for (const q of grid.get((u + i) + ":" + (v + j)) ?? [])
        if (Math.hypot(p.x - q.x, p.z - q.z) < spacing) return false;
    if (!accept(p)) return false;
    const key = u + ":" + v;
    const bucket = grid.get(key) ?? [];
    bucket.push(p);
    grid.set(key, bucket);
    active.push(p);
    points.push(p);
    return true;
  }
}
