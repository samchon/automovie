import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sqrtMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { upperSum } from "../../shape-separation/upperSum";
import { exactSlitInterior } from "./exactSlitInterior";
import { slitCoordinate } from "./slitCoordinate";
import { slitShare } from "./slitShare";

/** Open two oriented loops along the first closest segment pair in walk order. */
export function join(
  a: AutoMovieVector3Tuple[],
  b: AutoMovieVector3Tuple[],
  inserted: (
    p: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ) => void,
): AutoMovieVector3Tuple[] {
  if (!a.length || !b.length) return [];
  // One integer grid preserves differences across both walks. The same
  // source coordinates give the interval endpoints for broad rejection.
  const values: number[] = [1];
  for (const ring of [a, b])
    for (const point of ring) values.push(point[0], point[1], point[2]);
  const grid: bigint[] = finiteBinary64Grid(values);
  const units: bigint = grid[0]!;
  const base: number = 1 + 3 * a.length;
  const boxes: Float64Array = new Float64Array(6 * b.length);
  function bounds(p: number, q: number, box: Float64Array, offset: number): void {
    for (let k: number = 0; k < 3; ++k) {
      box[offset + k] = Math.min(values[p + k]!, values[q + k]!);
      box[offset + k + 3] = Math.max(values[p + k]!, values[q + k]!);
    }
  }
  for (let j: number = 0; j < b.length; ++j)
    bounds(base + 3 * j, base + 3 * ((j + 1) % b.length), boxes, 6 * j);

  let ai: number = 0, bi: number = 0;
  let ta: bigint = 0n, tb: bigint = 0n, divisor: bigint = 1n;
  let best: bigint = 1n, scale: bigint = 0n;
  let reach: number = Infinity;
  const box: Float64Array = new Float64Array(6);
  for (let i: number = 0; i < a.length && best !== 0n; ++i) {
    const p: number = 1 + 3 * i;
    const q: number = 1 + 3 * ((i + 1) % a.length);
    bounds(p, q, box, 0);
    const x: bigint[] = [grid[q]! - grid[p]!, grid[q + 1]! - grid[p + 1]!, grid[q + 2]! - grid[p + 2]!];
    const xx: bigint = x[0]! * x[0]! + x[1]! * x[1]! + x[2]! * x[2]!;
    pairs: for (let j: number = 0; j < b.length && best !== 0n; ++j) {
      for (let k: number = 0; k < 3; ++k)
        if (-upperSum(boxes[6 * j + k + 3]!, -box[k]!) > reach ||
            -upperSum(box[k + 3]!, -boxes[6 * j + k]!) > reach) continue pairs;
      const r: number = base + 3 * j;
      const s: number = base + 3 * ((j + 1) % b.length);
      let yy: bigint = 0n, xy: bigint = 0n, xz: bigint = 0n, yz: bigint = 0n, zz: bigint = 0n;
      for (let k: number = 0; k < 3; ++k) {
        const y: bigint = grid[s + k]! - grid[r + k]!;
        const z: bigint = grid[r + k]! - grid[p + k]!;
        yy += y * y;
        xy += x[k]! * y;
        xz += x[k]! * z;
        yz += y * z;
        zz += z * z;
      }
      // Square of |u X - v Y - d Z| / d, in common grid units.
      function offer(u: bigint, v: bigint, d: bigint): void {
        const residual: bigint = u * u * xx + v * v * yy + d * d * zz -
          2n * (u * v * xy + d * (u * xz - v * yz));
        const square: bigint = d * d;
        if (residual * scale >= best * square) return;
        best = residual;
        scale = square;
        reach = sqrtMotionKeyFraction({ numerator: residual, denominator: square * units * units }, 1);
        ai = i;
        bi = j;
        ta = u;
        tb = v;
        divisor = d;
      }
      // Each vertex belongs to its first incident edge. An earlier box
      // rejection also excludes both of that edge's endpoints.
      if (i === 0) {
        const [v, d] = slitShare(-yz, yy);
        offer(0n, v, d);
      }
      if (i + 1 < a.length) {
        const [v, d] = slitShare(xy - yz, yy);
        offer(d, v, d);
      }
      if (j === 0) {
        const [u, d] = slitShare(xz, xx);
        offer(u, 0n, d);
      }
      if (j + 1 < b.length) {
        const [u, d] = slitShare(xz + xy, xx);
        offer(u, d, d);
      }
      const pair = exactSlitInterior(xx, yy, xy, xz, yz);
      if (pair) offer(...pair);
    }
  }

  function open(
    ring: AutoMovieVector3Tuple[], start: number, edge: number, n: bigint,
  ): AutoMovieVector3Tuple[] {
    const next: number = (edge + 1) % ring.length;
    if (n === 0n || n === divisor) {
      const first: number = n === 0n ? edge : next;
      return [...ring.slice(first), ...ring.slice(0, first), ring[first]!];
    }
    const point: AutoMovieVector3Tuple = [0, 0, 0];
    for (let k: number = 0; k < 3; ++k)
      point[k] = slitCoordinate(grid[start + 3 * edge + k]!, grid[start + 3 * next + k]!, n, divisor, units);
    inserted(point, ring[edge]!, ring[next]!, roundMotionKeyFraction({ numerator: n, denominator: divisor }));
    return [point, ...ring.slice(edge + 1), ...ring.slice(0, edge + 1), point];
  }
  return [...open(a, 1, ai, ta), ...open(b, base, bi, tb)];
}
