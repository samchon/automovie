import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;

/** Error of linear interpolation of a bicubic, in the control net's units. */
function deviation(uu: number, vv: number, uv: number): number {
  return 6 * (uu + vv) / 8 + 9 * uv / 4;
}

/**
 * Bound the drawing error on the shared dyadic grid without materializing
 * a second, disconnected mesh. On reparameterizing a square of width h,
 * each second derivative has a factor h². Its remaining control vectors
 * are convex combinations of the original derivative controls.
 */
export function boundHumanPatchDeviation(net: readonly Point[], depth: number): number {
  let uu = 0;
  let vv = 0;
  let uv = 0;
  const square = (a: Point, b: Point, c: Point, d: Point): number => {
    const x = (d[0] - c[0]) - (b[0] - a[0]);
    const y = (d[1] - c[1]) - (b[1] - a[1]);
    const z = (d[2] - c[2]) - (b[2] - a[2]);
    return x * x + y * y + z * z;
  };
  for (let i = 0; i < 16; ++i) {
    if (i % 4 < 2) uu = Math.max(uu, square(net[i]!, net[i + 1]!, net[i + 1]!, net[i + 2]!));
    if (i < 8) vv = Math.max(vv, square(net[i]!, net[i + 4]!, net[i + 4]!, net[i + 8]!));
    if (i < 12 && i % 4 < 3) uv = Math.max(uv, square(net[i]!, net[i + 1]!, net[i + 4]!, net[i + 5]!));
  }
  let error: number = deviation(Math.sqrt(uu), Math.sqrt(vv), Math.sqrt(uv));
  for (let i: number = 0; i < depth; ++i) error /= 4;
  return error;
}

/**
 * Certify a bicubic cell against the requested drawing scale. Bounds are
 * evaluated on the derivative control nets, not at the emitted vertices.
 * A failed bound records the extra dyadic depth needed by this patch. A
 * single person's result cannot change the shared connectivity.
 */
export function boundHumanPatch(
  controls: readonly Point[],
  tolerance: number,
  step: number,
  maxDepth: number,
): {
  readonly depth: number;
  readonly error: number;
  readonly edge: number;
  readonly unresolved: number;
  readonly cells: number;
} {
  const half = (a: Point, b: Point): Point =>
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const split = (net: readonly Point[], along: boolean): [Point[], Point[]] => {
    const lo: Point[] = [];
    const hi: Point[] = [];
    const stride: number = along ? 1 : 4;
    for (let i: number = 0; i < 4; ++i) {
      const a: number = along ? 4 * i : i;
      const b: number = a + stride;
      const c: number = b + stride;
      const d: number = c + stride;
      const ab: Point = half(net[a]!, net[b]!);
      const bc: Point = half(net[b]!, net[c]!);
      const cd: Point = half(net[c]!, net[d]!);
      const left: Point = half(ab, bc);
      const right: Point = half(bc, cd);
      lo[a] = net[a]!;
      lo[b] = ab;
      lo[c] = left;
      lo[d] = hi[a] = half(left, right);
      hi[b] = right;
      hi[c] = cd;
      hi[d] = net[d]!;
    }
    return [lo, hi];
  };
  const cone: number = M.cos(Math.PI / 18);
  const inside = (vectors: Point[], axis: Point): boolean => {
    const radius: number = V.norm(axis);
    if (!(radius > 0)) return false;
    for (const v of vectors) {
      const projection: number = V.dot(v, axis);
      if (!(projection > 0 && projection >= cone * radius * V.norm(v))) return false;
    }
    return true;
  };
  let depth: number = 0;
  let edge: number = 0;
  let error: number = 0;
  let unresolved: number = 0;
  let cells: number = 0;
  const visit = (net: readonly Point[], level: number): void => {
    const u: Point[] = [];
    const v: Point[] = [];
    let du: number = 0;
    let dv: number = 0;
    let uu: number = 0;
    let vv: number = 0;
    let uv: number = 0;
    for (let i: number = 0; i < 16; ++i) {
      const x: number = i % 4;
      if (x < 3) {
        const d: Point = V.sub(net[i + 1]!, net[i]!);
        du = Math.max(du, V.norm(d));
        if (x > 0) uu = Math.max(uu, V.distance(d, u.at(-1)!));
        if (i >= 4) uv = Math.max(uv, V.distance(d, u[u.length - 3]!));
        u.push(d);
      }
      if (i < 12) {
        const d: Point = V.sub(net[i + 4]!, net[i]!);
        dv = Math.max(dv, V.norm(d));
        if (i >= 4) vv = Math.max(vv, V.distance(d, v[i - 4]!));
        v.push(d);
      }
    }
    const miss: number = deviation(uu, vv, uv);
    const length: number = 3 * (du + dv);
    const a = V.sub(net[3]!, net[0]!);
    const b = V.sub(net[12]!, net[0]!);
    const normal = V.cross(a, b);
    // Each axis may turn by at most ten degrees. Their projections on
    // the tangent plane stay ordered if the two cones cannot intersect.
    const valid: boolean = miss <= tolerance && length <= step && inside(u, a) && inside(v, b)
      && V.norm(normal) > M.sin(Math.PI / 9) * V.norm(a) * V.norm(b);
    if (!valid && level < maxDepth) {
      for (const strip of split(net, true))
        for (const child of split(strip, false)) visit(child, level + 1);
      return;
    }
    if (!valid) ++unresolved;
    depth = Math.max(depth, level);
    error = Math.max(error, miss);
    edge = Math.max(edge, length);
    ++cells;
  };
  visit(controls, 0);
  return { depth, error, edge, unresolved, cells };
}
