import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { rotateVector } from "../rotation/quaternion";
import { add, scale, subtract } from "../vectors/vector3";

/** Radius of the open disc in the site's XZ plane, measured against every rest solid. */
export function siteAperture(
  frame: IAutoMovieTransform,
  solids: Iterable<readonly IAutoMoviePhysicalShape[]>,
  observe?: (bisections: number) => void,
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
    if (low === high) {
      observe?.(0);
      return read(low);
    }
    const horizontal2: number = v.x * v.x + v.z * v.z;
    // Horizontal capsule (v.y === 0): cut disc radius is constant, so minimize XZ distance analytically.
    if (!v.y) {
      observe?.(0);
      const tStar: number =
        horizontal2 > 0
          ? Math.max(low, Math.min(high, -(p.x * v.x + p.z * v.z) / horizontal2))
          : low;
      const c: IAutoMovieVector3 = add(p, scale(v, tStar));
      const d: number = hypotBinary64(c.x, c.z);
      if (!d) return 0;
      return d - Math.sqrt(Math.max(0, (r - p.y) * (r + p.y)));
    }
    // Vertical capsule (v.x === 0 && v.z === 0): XZ distance is constant, so maximize cut disc radius
    // by minimizing |p.y + t * v.y| analytically over [low, high].
    if (horizontal2 === 0) {
      observe?.(0);
      const d: number = hypotBinary64(p.x, p.z);
      if (!d) return 0;
      const tStar: number = Math.max(low, Math.min(high, -p.y / v.y));
      const cy: number = p.y + tStar * v.y;
      return d - Math.sqrt(Math.max(0, (r - cy) * (r + cy)));
    }
    // General oblique capsule: check monotone slope at the interval endpoints before bisecting.
    const lowEval = evalAt(low);
    if (lowEval.d === 0) {
      observe?.(0);
      return 0;
    }
    if (lowEval.slope >= 0) {
      observe?.(0);
      return lowEval.val;
    }
    const highEval = evalAt(high);
    if (highEval.d === 0) {
      observe?.(0);
      return 0;
    }
    if (highEval.slope <= 0) {
      observe?.(0);
      return highEval.val;
    }
    let best: number = Math.min(lowEval.val, highEval.val);
    let steps: number = 0;
    while (low < high) {
      const t: number = (low + high) / 2;
      if (t === low || t === high) break;
      ++steps;
      const mid = evalAt(t);
      if (mid.d === 0) {
        observe?.(steps);
        return 0;
      }
      best = Math.min(best, mid.val);
      if (mid.slope === 0) break;
      if (mid.slope < 0) low = t;
      else high = t;
    }
    observe?.(steps);
    return best;

    function evalAt(
      t: number,
    ): { readonly d: number; readonly val: number; readonly slope: number } {
      const c: IAutoMovieVector3 = add(p, scale(v, t));
      const d: number = hypotBinary64(c.x, c.z);
      if (!d) return { d: 0, val: 0, slope: 0 };
      const width: number = Math.sqrt(Math.max(0, (r - c.y) * (r + c.y)));
      const slope: number = (c.x * v.x + c.z * v.z) * width + c.y * v.y * d;
      return { d, val: d - width, slope };
    }

    function read(t: number): number {
      const c: IAutoMovieVector3 = add(p, scale(v, t));
      const d: number = hypotBinary64(c.x, c.z);
      if (!d) return 0;
      return d - Math.sqrt(Math.max(0, (r - c.y) * (r + c.y)));
    }
  }
}
