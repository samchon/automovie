import type { IAutoMovieVector2 } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { weldDistance } from "../mesh-topology/weldDistance";

type Points = readonly IAutoMovieVector2[];
type Pair = readonly [bigint, bigint];
type Interval = readonly [Pair, Pair];
const WHOLE: Interval = [[1n, 0n], [0n, 1n]];

/**
 * A first self-contact of moving rings puts a vertex on a nonincident
 * segment. Check these contacts independently of the interior cap plan.
 * The same pair of knots can occur in several candidate triangulations.
 */
export function prepareFormBoundary(
  rest: Points, depths: ReadonlyMap<Points, number>, lengths: readonly number[],
): (a: Points, b: Points) => boolean {
  const next: number[] = [];
  for (const length of lengths) {
    const start = next.length;
    for (let i = 0; i < length; ++i) next.push(start + (i + 1) % length);
  }
  const pairs = new Map<Points, Map<Points, boolean>>();
  return (a, b) => {
    const prior = pairs.get(a)?.get(b) ?? pairs.get(b)?.get(a);
    if (prior !== undefined) return prior;
    const safe = separated(a, b);
    let values = pairs.get(a);
    if (!values) pairs.set(a, (values = new Map()));
    values.set(b, safe);
    return safe;
  };

  function separated(a: Points, b: Points): boolean {
    const depth = Math.min(depths.get(a)!, depths.get(b)!);
    let reach = Math.max(depths.get(a)!, depths.get(b)!) / 2;
    for (const points of [a, b])
      for (const { x, y } of points) reach = Math.max(reach, Math.abs(x), Math.abs(y));
    let scale = Math.max(reach, depths.get(rest)! / 2);
    for (const { x, y } of rest) scale = Math.max(scale, Math.abs(x), Math.abs(y));
    // Each ordinate is a rest value plus at most two weighted offsets.
    // Include subtraction, multiplication and accumulation roundoff.
    const error = 16 * (Number.EPSILON * scale + Number.MIN_VALUE);
    const pad = weldDistance(reach + error) + 2 * error;
    if (!(depth > pad) || reach === Infinity) return false;

    const raw = [error, pad];
    for (const points of [a, b])
      for (const { x, y } of points) raw.push(x, y);
    const values = raw.map(decomposeFiniteBinary64);
    let unit = Infinity;
    for (const { significand, exponent } of values)
      if (significand !== 0n) unit = Math.min(unit, exponent);
    const coords = values.map(({ significand, exponent }) =>
      significand === 0n ? 0n : significand << BigInt(exponent - unit));
    const epsilon = coords[0]!;
    const weld = coords[1]!;
    const count = a.length;
    const delta = (i: number, j: number, axis: number): Pair => {
      const first = 2 + 2 * i + axis;
      const last = 2 + 2 * j + axis;
      return [coords[first]! - coords[last]!, coords[first + 2 * count]! - coords[last + 2 * count]!];
    };
    // Linear motion stays in the box of the two endpoint segments. Query
    // only boxes meeting the moving vertex, including its weld margin.
    const edges = buildMeshQueryHierarchy(next.map((j, i) => {
      const low = [Math.min(a[i]!.x, a[j]!.x, b[i]!.x, b[j]!.x),
        Math.min(a[i]!.y, a[j]!.y, b[i]!.y, b[j]!.y), 0];
      const high = [Math.max(a[i]!.x, a[j]!.x, b[i]!.x, b[j]!.x),
        Math.max(a[i]!.y, a[j]!.y, b[i]!.y, b[j]!.y), 0];
      return { i, low, high, centre: low.map((v, k) => v / 2 + high[k]! / 2) };
    }));
    const stack: (typeof edges)[] = [];
    const candidates: number[] = [];
    for (let p = 0; p < count; ++p) {
      const left = Math.min(a[p]!.x, b[p]!.x) - 2 * pad;
      const right = Math.max(a[p]!.x, b[p]!.x) + 2 * pad;
      const bottom = Math.min(a[p]!.y, b[p]!.y) - 2 * pad;
      const top = Math.max(a[p]!.y, b[p]!.y) + 2 * pad;
      const outside = ({ low, high }: { low: readonly number[]; high: readonly number[] }): boolean =>
        low[0]! > right || low[1]! > top || high[0]! < left || high[1]! < bottom;
      stack.push(edges);
      candidates.length = 0;
      while (stack.length) {
        const node = stack.pop()!;
        if (outside(node)) continue;
        if (node.type === "leaf") {
          for (const edge of node.triangles) if (!outside(edge)) candidates.push(edge.i);
        } else stack.push(node.left, node.right);
      }
      for (const i of candidates) {
        const j = next[i]!;
        if (p === i) continue;
        const x = delta(p, i, 0);
        const y = delta(p, i, 1);
        if (p < i && clip(clip(clip(clip(WHOLE, x, weld), neg(x), weld), y, weld), neg(y), weld))
          return false;
        if (p === j) continue;
        const u = delta(p, j, 0);
        const v = delta(p, j, 1);
        const slack = 2n * epsilon;
        // Either endpoint may be the lesser one on each axis. Each
        // ordering yields a single closed interval, possibly one instant.
        for (const [left, right] of [[x, u], [u, x]] as const) {
          const span = clip(clip(WHOLE, left, slack), neg(right), slack);
          if (!span) continue;
          for (const [low, high] of [[y, v], [v, y]] as const) {
            const overlap = clip(clip(span, low, slack), neg(high), slack);
            if (overlap && !apart(x, y, u, v, overlap, epsilon)) return false;
          }
        }
      }
    }
    return true;
  }
}

function neg([a, b]: Pair): Pair {
  return [-a, -b];
}

/** Intersect with (1-t)a + tb >= -pad, storing endpoints as ratios (1-t):t. */
function clip(span: Interval | null, [a, b]: Pair, pad: bigint): Interval | null {
  if (!span) return null;
  const x = a + pad, y = b + pad;
  if (x >= 0n && y >= 0n) return span;
  if (x < 0n && y < 0n) return null;
  const [low, high] = span;
  const before = (p: Pair, q: Pair): boolean => p[1] * q[0] < q[1] * p[0];
  const zero: Pair = x < 0n ? [y, -x] : [-y, x];
  if (x < 0n) return before(high, zero) ? null : [before(low, zero) ? zero : low, high];
  return before(zero, low) ? null : [low, before(zero, high) ? zero : high];
}

/** The determinant must stay strictly on one side of zero over the clipped span. */
function apart(x: Pair, y: Pair, u: Pair, v: Pair, [lo, hi]: Interval, error: bigint): boolean {
  const at = ([a, b]: Pair, [s, t]: Pair): bigint => a * s + b * t;
  const det = (p: Pair, q: Pair): bigint => at(x, p) * at(v, q) - at(y, p) * at(u, q);
  const abs = (n: bigint): bigint => n < 0n ? -n : n;
  const bound = (p: Pair): bigint => abs(p[0]) > abs(p[1]) ? abs(p[0]) : abs(p[1]);
  const uncertainty = 2n * error * (bound(x) + bound(y) + bound(u) + bound(v) + 4n * error);
  const start = det(lo, lo);
  const sign = start > 0n ? 1n : -1n;
  const margin = (p: Pair, q: Pair): bigint =>
    sign * det(p, q) - uncertainty * (p[0] + p[1]) * (q[0] + q[1]);
  const a = margin(lo, lo);
  const b = margin(lo, hi) + margin(hi, lo);
  const c = margin(hi, hi);
  return a > 0n && c > 0n && (b >= 0n || b * b < 4n * a * c);
}
