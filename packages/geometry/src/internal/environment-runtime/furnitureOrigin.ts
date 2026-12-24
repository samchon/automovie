import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";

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
  for (const x of xs) for (const z of zs) {
    const d: number = hypotBinary64(x, z);
    if (d >= distance || box.min.x + x < room.min.x - eps || box.max.x + x > room.max.x + eps ||
      box.min.z + z < room.min.z - eps || box.max.z + z > room.max.z + eps) continue;
    if (
      ranges.some((r) => x > r.x0 + eps && x < r.x1 - eps && z > r.z0 + eps && z < r.z1 - eps)
    )
      continue;
    distance = d;
    fix =
      "move its origin to x " + (point.x +
      x) + ", z " + (point.z +
      z) + ", the nearest clear origin at this heading";
  }
  return fix;
}
