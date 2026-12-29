import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { exactSlitInterior } from "./exactSlitInterior";
import { slitCoordinate } from "./slitCoordinate";
import { slitShare } from "./slitShare";

const MIN_SQUARE = powerOfTwo(-400);
const MAX_SQUARE = powerOfTwo(400);
const MAX_OFFSET = powerOfTwo(200);

/** Open two oriented loops along their closest segment-to-segment slit. */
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
  let ai: number = 0,
    bi: number = 0,
    ta: number = 0,
    tb: number = 0,
    best: number = Infinity;
  if (!a.length || !b.length) return [];
  const boxes = new Float64Array(6 * b.length);
  function bounds(ring: AutoMovieVector3Tuple[], i: number, box: Float64Array, offset: number): void {
    const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
    for (let k = 0; k < 3; ++k) {
      const x = p[k]!, y = q[k]!;
      box[offset + k] = Math.min(x, y);
      box[offset + k + 3] = Math.max(x, y);
    }
  }
  for (let j = 0; j < b.length; ++j) bounds(b, j, boxes, 6 * j);
  const box = new Float64Array(6);
  let reach = Infinity;
  function accept(i: number, j: number, u: number, v: number): void {
    const p = a[i]!, q = a[(i + 1) % a.length]!;
    const r = b[j]!, s = b[(j + 1) % b.length]!;
    const d = hypotBinary64(
      slitCoordinate(p[0], q[0], u) - slitCoordinate(r[0], s[0], v),
      slitCoordinate(p[1], q[1], u) - slitCoordinate(r[1], s[1], v),
      slitCoordinate(p[2], q[2], u) - slitCoordinate(r[2], s[2], v),
    );
    if (d < best) {
      best = d;
      // Allow the rounding of the interval gap, the witness difference
      // and the three-ulp length bound, including subnormal differences.
      reach = best * (1 + 8 * Number.EPSILON) + 8 * Number.MIN_VALUE;
      ai = i;
      bi = j;
      ta = u;
      tb = v;
    }
  }
  for (let i = 0; i < a.length && best !== 0; ++i) {
    bounds(a, i, box, 0);
    const p = a[i]!, q = a[(i + 1) % a.length]!;
    const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2];
    const xx = x * x + y * y + z * z;
    pairs: for (let j = 0; j < b.length && best !== 0; ++j) {
      for (let k = 0; k < 3; ++k)
        if (box[k]! - boxes[6 * j + k + 3]! > reach ||
            boxes[6 * j + k]! - box[k + 3]! > reach) continue pairs;
      const r = b[j]!, s = b[(j + 1) % b.length]!;
      // Offer each vertex at its first incident edge in the original
      // traversal. A rejected edge already excluded both endpoints.
      if (i === 0) accept(i, j, 0, slitShare(p, r, s));
      if (i + 1 < a.length) accept(i, j, 1, slitShare(q, r, s));
      if (j === 0) accept(i, j, slitShare(r, p, q), 0);
      if (j + 1 < b.length) accept(i, j, slitShare(s, p, q), 1);
      const dx = s[0] - r[0], dy = s[1] - r[1], dz = s[2] - r[2];
      const rx = r[0] - p[0], ry = r[1] - p[1], rz = r[2] - p[2];
      if ((x === 0 && y === 0 && z === 0) || (dx === 0 && dy === 0 && dz === 0)) continue;
      // Axis-parallel edges have no isolated interior minimum.
      if (Number(x !== 0 || dx !== 0) + Number(y !== 0 || dy !== 0) + Number(z !== 0 || dz !== 0) === 1)
        continue;
      const yy = dx * dx + dy * dy + dz * dz;
      const xy = x * dx + y * dy + z * dz;
      const xz = x * rx + y * ry + z * rz;
      const yz = dx * rx + dy * ry + dz * rz;
      const den = xx * yy - xy * xy;
      // Four factors enter each determinant. Keep guard bits for their
      // sums and use exact products when cancellation can hide a crossing.
      if (!(den > 32 * Number.EPSILON * xx * yy &&
        xx >= MIN_SQUARE && yy >= MIN_SQUARE && xx <= MAX_SQUARE && yy <= MAX_SQUARE &&
        Math.max(Math.abs(rx), Math.abs(ry), Math.abs(rz)) <= MAX_OFFSET)) {
        const pair = exactSlitInterior(p, q, r, s);
        if (pair) accept(i, j, pair[0], pair[1]);
        continue;
      }
      const u = (xz * yy - yz * xy) / den;
      const v = (xz * xy - yz * xx) / den;
      if (u > 0 && u < 1 && v > 0 && v < 1) accept(i, j, u, v);
    }
  }
  function open(
    ring: AutoMovieVector3Tuple[],
    edge: number,
    t: number,
  ): AutoMovieVector3Tuple[] {
    const next: number = (edge + 1) % ring.length;
    if (t === 0 || t === 1) {
      const start: number = t === 0 ? edge : next;
      const walk: AutoMovieVector3Tuple[] = [
        ...ring.slice(start),
        ...ring.slice(0, start),
      ];
      return [...walk, walk[0]!];
    }
    const first = ring[edge]!, last = ring[next]!;
    const p: AutoMovieVector3Tuple = [
      slitCoordinate(first[0], last[0], t),
      slitCoordinate(first[1], last[1], t),
      slitCoordinate(first[2], last[2], t),
    ];
    inserted(p, first, last, t);
    return [p, ...ring.slice(edge + 1), ...ring.slice(0, edge + 1), p];
  }
  return [...open(a, ai, ta), ...open(b, bi, tb)];
}
