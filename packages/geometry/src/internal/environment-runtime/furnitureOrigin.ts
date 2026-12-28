import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { searchSorted } from "../sorted-search/searchSorted";

// For axis-aligned rectangles each forbidden origin is an open rectangle
// (Minkowski difference). A nearest free point is the original point, an
// orthogonal edge projection, or a pair of boundary coordinates.
export function furnitureOrigin(
  point: IAutoMovieVector3, box: IAutoMovieWorldBounds, room: IAutoMovieWorldBounds,
  others: readonly IAutoMovieWorldBounds[],
): string {
  const ranges = others.map((other) => ({
    x0: other.min.x - box.max.x,
    x1: other.max.x - box.min.x,
    z0: other.min.z - box.max.z,
    z1: other.max.z - box.min.z,
  }));
  const xs = new Set([0, room.min.x - box.min.x, room.max.x - box.max.x]);
  const zs = new Set([0, room.min.z - box.min.z, room.max.z - box.max.z]);
  for (const range of ranges) {
    xs.add(range.x0).add(range.x1);
    zs.add(range.z0).add(range.z1);
  }
  let distance: number = Infinity;
  let fix: string = "turn it, free some of the floor or enlarge the room, because no clear origin exists in the room at this heading";
  const eps = placeWeldDistance(
    [room, box, ...others].flatMap(({ min, max }) => [min, max]),
  );
  // Mark each forbidden interval by its two ends. A prefix sum covers a
  // column in linear work. Visit the free candidates in their original
  // insertion order so ties, including rounded distances, keep their answer.
  const heights = [...zs].filter((z) =>
    box.min.z + z >= room.min.z - eps && box.max.z + z <= room.max.z + eps);
  const sorted = [...heights].sort((a, b) => a - b);
  const order = heights.map((z) => searchSorted(sorted, z, "left"));
  const intervals = ranges.map(({ x0, x1, z0, z1 }) => ({
    low: x0 + eps, high: x1 - eps,
    start: searchSorted(sorted, z0 + eps, "right"),
    end: searchSorted(sorted, z1 - eps, "left"),
  }));
  const coverage = new Int32Array(sorted.length + 1);
  for (const x of xs) {
    if (box.min.x + x < room.min.x - eps || box.max.x + x > room.max.x + eps) continue;
    coverage.fill(0);
    for (const { low, high, start, end } of intervals)
      if (x > low && x < high && start < end) {
        ++coverage[start]!;
        --coverage[end]!;
      }
    for (let i = 1; i < sorted.length; ++i) coverage[i] = coverage[i]! + coverage[i - 1]!;
    let nearest = distance;
    for (let i = 0; i < heights.length; ++i) {
      const z = heights[i]!;
      if (coverage[order[i]!] !== 0 || Math.abs(z) >= nearest) continue;
      nearest = Math.abs(z);
      const d = hypotBinary64(x, z);
      if (d >= distance) continue;
      distance = d;
      fix = "move its origin to x " + (point.x + x) + ", z " + (point.z + z) +
        ", the nearest clear origin at this heading";
    }
  }
  return fix;
}
