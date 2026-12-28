import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuadraticRow,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Step within the tangent plane of a vertex to the place that lies farthest
 * inside the sides across from it.
 *
 * All faces around the vertex face the surface where it lies inside every side.
 * The mean of its neighbors need not lie there when the rim around them bends
 * inward, as a crease does. The distance to each side is linear in the step, so
 * the largest least distance is a linear program. Where no place lies inside
 * all sides, the step goes where the worst side is missed by the least.
 *
 * @param sides Two vertices each, in the turning of their face, so the inside
 *   lies to the left as seen from outside of the surface.
 * @param form For a triangulated net, the least signed mean ratio around the
 *   vertex. Untangle against the three normals of each face first. Once all
 *   face outward, improve the ratio itself. A contour polygon has no chosen
 *   diagonal yet and uses the vertex normal and side distances alone.
 * @returns Null when the program has no full solution.
 * @reference [Freitag and Plassmann 2000](https://doi.org/10.1002/1097-0207(20000910/20)49:1/2%3C109::AID-NME925%3E3.0.CO;2-U): local untangling of a mesh by a linear program. It takes areas where this takes distances.
 */
export function findWidestLoftStep({
  positions,
  normals,
  vertex,
  sides,
  form,
  solve = AutoMovieGeometryMath.solveQuadraticProgram,
}: {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly vertex: number;
  readonly sides: readonly (readonly [number, number])[];
  readonly form?: number;
  readonly solve?: typeof AutoMovieGeometryMath.solveQuadraticProgram;
}): AutoMovieVector3Tuple | null {
  const normal: [number, number, number] = [
    normals[3 * vertex]!,
    normals[3 * vertex + 1]!,
    normals[3 * vertex + 2]!,
  ];
  const fromVertex = (id: number): number[] =>
    [0, 1, 2].map((a) => positions[3 * id + a]! - positions[3 * vertex + a]!);
  // For step p the projected double area A is linear, and the sum of
  // squared edge lengths is D(p) = D(0) - 2 (from + to)·p + 2 |p|².
  // Improve A / D past q by maximising the least A - q D. Every row
  // shares the quadratic term, so one diagonal penalty suffices.
  const q: number = Math.max(0, form ?? 0) / (2 * Math.sqrt(3));
  let reach: number = 0;
  const sideWeights: [number, number, number][] = [];
  const sideLowers: number[] = [];
  for (const side of sides) {
    const [from, to] = side.map(fromVertex) as [number[], number[]];
    for (const [x, y, z] of [from, to] as AutoMovieVector3Tuple[])
      reach = Math.max(reach, hypotBinary64(x, y, z));
    // With the normals frozen, the signed area at p is
    // (p - from) dot (outward cross (to - from)). The vertex's own
    // normal still defines the tangent plane in which p can move.
    // For a sound face rateLoftFace uses the full area. Project onto
    // its current unit face normal: this lower bound agrees at p = 0.
    // A shading normal would already discount a tilted face at rest.
    const outward = q > 0
      ? [
          from[1]! * to[2]! - from[2]! * to[1]!,
          from[2]! * to[0]! - from[0]! * to[2]!,
          from[0]! * to[1]! - from[1]! * to[0]!,
        ]
      : form !== undefined
        ? normal.map(
            (n, i) => n + normals[3 * side[0] + i]! + normals[3 * side[1] + i]!,
          )
        : normal;
    // Normalize before multiplying by an edge. A cubic intermediate
    // could overflow even when every area and squared length fits.
    const area: number = q > 0
      ? hypotBinary64(outward[0]!, outward[1]!, outward[2]!)
      : 0;
    if (q > 0) {
      if (area === 0) continue;
      for (let a = 0; a < 3; ++a) outward[a]! /= area;
    }
    const inward: [number, number, number] = [
      outward[1]! * (to[2]! - from[2]!) - outward[2]! * (to[1]! - from[1]!),
      outward[2]! * (to[0]! - from[0]!) - outward[0]! * (to[2]! - from[2]!),
      outward[0]! * (to[1]! - from[1]!) - outward[1]! * (to[0]! - from[0]!),
    ];
    const size: number = q > 0 ? 1 : hypotBinary64(inward[0], inward[1], inward[2]);
    if (size === 0) continue;
    const weights: [number, number, number] = q > 0
      ? inward
      : [inward[0] / size, inward[1] / size, inward[2] / size];
    let lower: number = q > 0
      ? -area
      : (inward[0] * from[0]! + inward[1] * from[1]! + inward[2] * from[2]!) / size;
    if (q > 0) for (let a = 0; a < 3; ++a) {
      const u = from[a]!, v = to[a]!, edge = v - u;
      weights[a]! += 2 * q * (u + v);
      lower += q * (u * u + v * v + edge * edge);
    }
    sideWeights.push(weights);
    sideLowers.push(lower);
  }
  // For q === 0 the problem is a bounded 2D linear program in the tangent plane of `normal`.
  if (q === 0) {
    const solved: AutoMovieVector3Tuple | null | undefined = solveTangentLinearProgram(
      normal,
      reach,
      sideWeights,
      sideLowers,
    );
    if (solved !== undefined) return solved;
  }
  const rows: IAutoMovieQuadraticRow[] = [
    { indices: [0, 1, 2], weights: normal, lower: 0, upper: 0 },
  ];
  for (let i: number = 0; i < sideWeights.length; ++i) {
    const w = sideWeights[i]!;
    rows.push({
      indices: [0, 1, 2, 3],
      weights: [w[0], w[1], w[2], -1],
      lower: sideLowers[i]!,
      upper: null,
    });
  }
  // An open rim bounds the distance on some sides only. No vertex goes farther than its farthest neighbor.
  for (let a: number = 0; a < 3; ++a)
    rows.push({ indices: [a], weights: [1], lower: -reach, upper: reach });
  const { status, primal } = solve({
    diagonal: [4 * q, 4 * q, 4 * q, 0],
    linear: [0, 0, 0, -1],
    rows,
  });
  return status === 1 ? [primal[0]!, primal[1]!, primal[2]!] : null;
}

type Point2 = readonly [number, number];

/**
 * Exact bounded 2D linear program for q === 0: maximize t subject to
 * p = x*u + y*v in [-reach, reach]^3 and t <= w_i·p - lower_i.
 * Returns null if unbounded (no active side rows), undefined to fall back to QP on degenerate zero normal.
 */
function solveTangentLinearProgram(
  normal: readonly [number, number, number],
  reach: number,
  sideWeights: readonly (readonly [number, number, number])[],
  sideLowers: readonly number[],
): AutoMovieVector3Tuple | null | undefined {
  const m: number = sideWeights.length;
  if (m === 0) return null;
  const nLen: number = hypotBinary64(normal[0], normal[1], normal[2]);
  if (nLen === 0) return undefined;
  if (reach === 0) return [0, 0, 0];

  const nx: number = normal[0] / nLen;
  const ny: number = normal[1] / nLen;
  const nz: number = normal[2] / nLen;

  let rx: number;
  let ry: number;
  let rz: number;
  const ax: number = Math.abs(nx);
  const ay: number = Math.abs(ny);
  const az: number = Math.abs(nz);
  if (ax <= ay && ax <= az) {
    rx = 0;
    ry = -nz;
    rz = ny;
  } else if (ay <= az) {
    rx = nz;
    ry = 0;
    rz = -nx;
  } else {
    rx = -ny;
    ry = nx;
    rz = 0;
  }
  const rLen: number = hypotBinary64(rx, ry, rz);
  const ux: number = rx / rLen;
  const uy: number = ry / rLen;
  const uz: number = rz / rLen;
  const vx: number = ny * uz - nz * uy;
  const vy: number = nz * ux - nx * uz;
  const vz: number = nx * uy - ny * ux;

  const a: Float64Array = new Float64Array(m);
  const b: Float64Array = new Float64Array(m);
  const c: Float64Array = new Float64Array(m);
  for (let i: number = 0; i < m; ++i) {
    const w = sideWeights[i]!;
    a[i] = w[0] * ux + w[1] * uy + w[2] * uz;
    b[i] = w[0] * vx + w[1] * vy + w[2] * vz;
    c[i] = -sideLowers[i]!;
  }

  const tol: number = 1e-12 * Math.max(1, reach);
  const bound: number = 2 * reach;
  let boxPoly: Point2[] = [
    [-bound, -bound],
    [bound, -bound],
    [bound, bound],
    [-bound, bound],
  ];
  const uArr: readonly [number, number, number] = [ux, uy, uz];
  const vArr: readonly [number, number, number] = [vx, vy, vz];
  for (let axis: number = 0; axis < 3; ++axis) {
    const ua: number = uArr[axis]!;
    const va: number = vArr[axis]!;
    boxPoly = clipHalfPlane(boxPoly, ua, va, reach, tol);
    boxPoly = clipHalfPlane(boxPoly, -ua, -va, reach, tol);
  }
  if (boxPoly.length === 0) return undefined;

  let [bestX, bestY, bestT] = maximizeOnPolygon(boxPoly, a[0]!, b[0]!, c[0]!, tol);
  for (let k: number = 1; k < m; ++k) {
    const ak: number = a[k]!;
    const bk: number = b[k]!;
    const ck: number = c[k]!;
    const val: number = ak * bestX + bk * bestY + ck;
    if (bestT <= val + tol) continue;
    let poly: Point2[] = boxPoly;
    for (let j: number = 0; j < k && poly.length > 0; ++j)
      poly = clipHalfPlane(poly, ak - a[j]!, bk - b[j]!, c[j]! - ck, tol);
    if (poly.length === 0) return undefined;
    [bestX, bestY, bestT] = maximizeOnPolygon(poly, ak, bk, ck, tol);
  }

  return [
    bestX * ux + bestY * vx,
    bestX * uy + bestY * vy,
    bestX * uz + bestY * vz,
  ];
}

function clipHalfPlane(
  poly: readonly Point2[],
  hx: number,
  hy: number,
  rhs: number,
  tol: number,
): Point2[] {
  const n: number = poly.length;
  if (n === 0) return [];
  const len: number = hypotBinary64(hx, hy);
  if (len === 0) return rhs >= -tol ? poly.slice() : [];
  const px: number = hx / len;
  const py: number = hy / len;
  const d: number = rhs / len;
  if (n === 1) {
    const [x, y] = poly[0]!;
    return px * x + py * y <= d + tol ? [poly[0]!] : [];
  }
  const out: Point2[] = [];
  const pushUnique = (x: number, y: number): void => {
    if (out.length > 0) {
      const prev = out[out.length - 1]!;
      if (Math.abs(prev[0] - x) <= 1e-14 && Math.abs(prev[1] - y) <= 1e-14) return;
    }
    out.push([x, y]);
  };
  for (let i: number = 0; i < n; ++i) {
    const [x0, y0] = poly[i]!;
    const [x1, y1] = poly[(i + 1) % n]!;
    const v0: number = px * x0 + py * y0 - d;
    const v1: number = px * x1 + py * y1 - d;
    const in0: boolean = v0 <= tol;
    const in1: boolean = v1 <= tol;
    if (in0) pushUnique(x0, y0);
    if (in0 !== in1) {
      const denom: number = v0 - v1;
      const s: number = denom !== 0 ? Math.min(1, Math.max(0, v0 / denom)) : 0.5;
      pushUnique(x0 + s * (x1 - x0), y0 + s * (y1 - y0));
    }
  }
  if (out.length > 1) {
    const first = out[0]!;
    const last = out[out.length - 1]!;
    if (Math.abs(first[0] - last[0]) <= 1e-14 && Math.abs(first[1] - last[1]) <= 1e-14)
      out.pop();
  }
  return out;
}

function maximizeOnPolygon(
  poly: readonly Point2[],
  ox: number,
  oy: number,
  oc: number,
  tol: number,
): readonly [number, number, number] {
  const oLen: number = hypotBinary64(ox, oy);
  if (oLen <= 1e-14) {
    const [x, y] = closestToOriginOnPolygon(poly, tol);
    return [x, y, ox * x + oy * y + oc];
  }
  let bestT: number = -Infinity;
  for (let i: number = 0; i < poly.length; ++i) {
    const [x, y] = poly[i]!;
    const val: number = ox * x + oy * y + oc;
    if (val > bestT) bestT = val;
  }
  const slack: number = tol * Math.max(1, oLen);
  let minProj: number = Infinity;
  let maxProj: number = -Infinity;
  let firstX: number = poly[0]![0];
  let firstY: number = poly[0]![1];
  let lastX: number = firstX;
  let lastY: number = firstY;
  const tx: number = -oy / oLen;
  const ty: number = ox / oLen;
  for (let i: number = 0; i < poly.length; ++i) {
    const [x, y] = poly[i]!;
    if (ox * x + oy * y + oc < bestT - slack) continue;
    const proj: number = x * tx + y * ty;
    if (proj < minProj) {
      minProj = proj;
      firstX = x;
      firstY = y;
    }
    if (proj > maxProj) {
      maxProj = proj;
      lastX = x;
      lastY = y;
    }
  }
  const dx: number = lastX - firstX;
  const dy: number = lastY - firstY;
  const d2: number = dx * dx + dy * dy;
  if (d2 <= 1e-28) return [firstX, firstY, bestT];
  const s: number = Math.min(1, Math.max(0, -(firstX * dx + firstY * dy) / d2));
  const rx: number = firstX + s * dx;
  const ry: number = firstY + s * dy;
  return [rx, ry, ox * rx + oy * ry + oc];
}

function closestToOriginOnPolygon(
  poly: readonly Point2[],
  tol: number,
): Point2 {
  const n: number = poly.length;
  if (n === 1) return poly[0]!;
  if (n >= 3) {
    let inside: boolean = true;
    for (let i: number = 0; i < n; ++i) {
      const [x0, y0] = poly[i]!;
      const [x1, y1] = poly[(i + 1) % n]!;
      const cross: number = (x1 - x0) * -y0 - (y1 - y0) * -x0;
      if (cross < -tol * hypotBinary64(x1 - x0, y1 - y0)) {
        inside = false;
        break;
      }
    }
    if (inside) return [0, 0];
  }
  let bestD2: number = Infinity;
  let bestX: number = poly[0]![0];
  let bestY: number = poly[0]![1];
  for (let i: number = 0; i < n; ++i) {
    const [x0, y0] = poly[i]!;
    const [x1, y1] = poly[(i + 1) % n]!;
    const dx: number = x1 - x0;
    const dy: number = y1 - y0;
    const d2: number = dx * dx + dy * dy;
    const s: number = d2 > 0 ? Math.min(1, Math.max(0, -(x0 * dx + y0 * dy) / d2)) : 0;
    const cx: number = x0 + s * dx;
    const cy: number = y0 + s * dy;
    const dist2: number = cx * cx + cy * cy;
    if (dist2 < bestD2) {
      bestD2 = dist2;
      bestX = cx;
      bestY = cy;
    }
  }
  return [bestX, bestY];
}
