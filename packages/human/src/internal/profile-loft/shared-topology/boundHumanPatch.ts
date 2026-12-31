import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanPatchDeviation } from "./humanPatchDeviation";

type Point = AutoMovieVector3Tuple;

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
      hi[a] = half(left, right);
      lo[d] = hi[a]!;
      hi[b] = right;
      hi[c] = cd;
      hi[d] = net[d]!;
    }
    return [lo, hi];
  };
  const cone: number = AutoMovieGeometryMath.cos(Math.PI / 18);
  const inside = (vectors: Point[], axis: Point): boolean => {
    const radius: number = AutoMovieGeometrySolidVector.norm(axis);
    if (!(radius > 0)) return false;
    for (const v of vectors) {
      const projection: number = AutoMovieGeometrySolidVector.dot(v, axis);
      if (!(projection > 0 && projection >= cone * radius * AutoMovieGeometrySolidVector.norm(v))) return false;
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
        const d: Point = AutoMovieGeometrySolidVector.sub(net[i + 1]!, net[i]!);
        du = Math.max(du, AutoMovieGeometrySolidVector.norm(d));
        if (x > 0) uu = Math.max(uu, AutoMovieGeometrySolidVector.distance(d, u.at(-1)!));
        if (i >= 4) uv = Math.max(uv, AutoMovieGeometrySolidVector.distance(d, u[u.length - 3]!));
        u.push(d);
      }
      if (i < 12) {
        const d: Point = AutoMovieGeometrySolidVector.sub(net[i + 4]!, net[i]!);
        dv = Math.max(dv, AutoMovieGeometrySolidVector.norm(d));
        if (i >= 4) vv = Math.max(vv, AutoMovieGeometrySolidVector.distance(d, v[i - 4]!));
        v.push(d);
      }
    }
    const miss: number = humanPatchDeviation(uu, vv, uv);
    const length: number = 3 * (du + dv);
    const a = AutoMovieGeometrySolidVector.sub(net[3]!, net[0]!);
    const b = AutoMovieGeometrySolidVector.sub(net[12]!, net[0]!);
    const normal = AutoMovieGeometrySolidVector.cross(a, b);
    // Each axis may turn by at most ten degrees. Their projections on
    // the tangent plane stay ordered if the two cones cannot intersect.
    const valid: boolean = miss <= tolerance && length <= step && inside(u, a) && inside(v, b)
      && AutoMovieGeometrySolidVector.norm(normal) > AutoMovieGeometryMath.sin(Math.PI / 9) * AutoMovieGeometrySolidVector.norm(a) * AutoMovieGeometrySolidVector.norm(b);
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
