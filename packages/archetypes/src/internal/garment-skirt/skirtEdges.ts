import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ISkirtEdge } from "./ISkirtEdge";

/** Use each physical edge once, measuring its rest length before placement. */
export function skirtEdges(topology: IAutoMovieGarmentTopology): ISkirtEdge[] {
  const { indices, flat, particles, masses } = topology;
  const edges: ISkirtEdge[] = [];
  // Jolt SoftBodySharedSettings::CreateConstraints, Distance bend model.
  // Express both opposing vertices in the same flat edge frame, even
  // across two different charts. Their perpendicular distances add.
  const seen: Map<number, [number, number, number]> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const j: number = indices[i]!;
    const k: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const a: number = particles[j]!;
    const b: number = particles[k]!;
    const key: number = Math.min(a, b) * masses.length + Math.max(a, b);
    const p: IAutoMovieVector2 = flat[j]!;
    const q: IAutoMovieVector2 = flat[k]!;
    const opposite: number = indices[i % 3 === 0 ? i + 2 : i - 1]!;
    const r: IAutoMovieVector2 = flat[opposite]!;
    const rest: number = Math.hypot(p.x - q.x, p.y - q.y);
    const u: number = (q.x - p.x) / rest;
    const v: number = (q.y - p.y) / rest;
    const along: number = (r.x - p.x) * u + (r.y - p.y) * v;
    const height: number = (r.y - p.y) * u - (r.x - p.x) * v;
    const other: [number, number, number] | undefined = seen.get(key);
    if (!other) {
      seen.set(key, [particles[opposite]!, along, height]);
      edges.push({ a, b, rest, bend: false });
    } else {
      edges.push({
        a: other[0],
        b: particles[opposite]!,
        bend: true,
        rest: Math.hypot(rest - along - other[1], height + other[2]),
      });
    }
  }
  return edges;
}
