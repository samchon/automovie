import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { rotateVector } from "../rotation/quaternion";
import { add, scale, subtract } from "../vectors/vector3";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** Radius of the open disc in the site's XZ plane, measured against every rest solid. */
export function siteAperture(
  frame: IAutoMovieTransform, solids: Iterable<readonly IAutoMoviePhysicalShape[]>,
): number {
  const local = prepareRelative({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const hull = prepareVertices("x", "z");
  let radius: number = Infinity;
  for (const group of solids) for (const shape of group) {
    const pose = local(shape.transform);
    if (shape.kind === "sphere" || shape.kind === "capsule") {
      const axis = rotateVector(pose.rotation, { x: 0, y: 1, z: 0 });
      const half = shape.kind === "capsule" ? shape.halfLength : 0;
      radius =
        Math.min(radius, rounded(pose.position, axis, half, shape.radius));
      continue;
    }
    const point = preparePoint(pose);
    const cuts: IAutoMovieVector3[] = [];
    if (shape.kind === "box") {
      const corners = Array.from({ length: 8 }, (_, i) =>
        point(readPhysicalBoxCorner(shape.halfExtents, i)),
      );
      for (const [i, a] of corners.entries())
        for (const bit of [1, 2, 4])
          if (!(i &
          bit))
          intersect(a, corners[i | bit]!);
    } else {
      const cell = readPhysicalShapeHull(shape);
      if (cell.edges)
        for (const [a, b] of cell.edges) intersect(point(a), point(b));
      else for (const { loop } of cell.faces)
        for (const [i, a] of loop.entries())
          intersect(point(a), point(loop[(i + 1) % loop.length]!));
    }
    if (!cuts.length) continue;
    const ring = hull(cuts);
    let inside: boolean = ring.length >= 3;
    for (const [i, a] of ring.entries()) {
      const b = ring[(i + 1) % ring.length]!;
      const x = b.x - a.x;
      const z = b.z - a.z;
      if (a.x * b.z < a.z * b.x) inside = false;
      const d = x * x + z * z;
      const t = d ? Math.max(0, Math.min(1, -(a.x * x + a.z * z) / d)) : 0;
      radius = Math.min(radius, hypotBinary64(a.x + t * x, a.z + t * z));
    }
    if (inside)
      throw new RangeError("A solid covers the centre of the opening");

    function intersect(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
      if (a.y === 0) cuts.push(a);
      if (b.y === 0) cuts.push(b);
      if (a.y < 0 && b.y > 0 || a.y > 0 && b.y < 0)
        cuts.push(add(a, scale(subtract(b, a), a.y / (a.y - b.y))));
    }
  }
  // Unobstructed openings leave radius at the Infinity sentinel.
  if (radius <= 0 || radius === Infinity)
    throw new RangeError("No finite positive circular opening");
  return radius;

  // A capsule is the union of balls along its spine. Each cuts out a disc.
  // Projected centre distance minus disc radius is convex, with monotone slope.
  function rounded(
    p: IAutoMovieVector3,
    v: IAutoMovieVector3,
    half: number,
    r: number,
  ): number {
    let low = -half;
    let high = half;
    if (v.y) {
      const a = (-r - p.y) / v.y;
      const b = (r - p.y) / v.y;
      low = Math.max(low, Math.min(a, b));
      high = Math.min(high, Math.max(a, b));
    } else if (Math.abs(p.y) > r) return Infinity;
    if (low > high) return Infinity;
    let best = Math.min(read(low), read(high));
    while (low < high) {
      const t = (low + high) / 2;
      if (t === low || t === high) break;
      const c = add(p, scale(v, t));
      const d = hypotBinary64(c.x, c.z);
      const width = Math.sqrt(Math.max(0, (r - c.y) * (r + c.y)));
      if (!d) return 0;
      best = Math.min(best, d - width);
      const slope = (c.x * v.x + c.z * v.z) * width + c.y * v.y * d;
      if (slope === 0) break;
      if (slope < 0) low = t;
      else high = t;
    }
    return best;

    function read(t: number): number {
      const c = add(p, scale(v, t));
      return hypotBinary64(c.x, c.z) -
        Math.sqrt(Math.max(0, (r - c.y) * (r + c.y)));
    }
  }
}
