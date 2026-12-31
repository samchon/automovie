import type {
  IAutoMovieQuadraticRow,
  IAutoMovieVector3,
} from "@automovie/interface";

import { leastUnderRows } from "./leastUnderRows";

interface IKey {
  readonly second: number;
  readonly place: IAutoMovieVector3;
  readonly rate: IAutoMovieVector3;
  readonly passes?: boolean;
}

/**
 * Enforce one-sided unilateral vertical support acceleration bounds `a(t) >= -most`
 * across a run of cubic vertical keys (#8517).
 *
 * For a Hermite cubic over `h = t_{i+1} - t_i` with mean slope `m = (y_{i+1} - y_i) / h`
 * and endpoint rates `u, v`, acceleration is linear on `[t_i, t_{i+1}]` and satisfies
 * `a(t) >= -most` everywhere iff both endpoints do:
 *   `a_0 = (6m - 4u - 2v) / h >= -most`  <=>  `4u + 2v <= 6m + most * h`
 *   `a_1 = (-6m + 2u + 4v) / h >= -most` <=>  `2u + 4v >= 6m - most * h`
 *
 * Adjusts only free interior vertical rates (and unpinned boundary rates when allowed),
 * plus free passing interior heights when no rate choice alone can close a short span. Where
 * neither alone can, one least-change program moves both, and the keys stay when it finds none.
 * Preserves hard events, timestamps, fixed endpoints, zero-g runs, and horizontal axes.
 */
export function boundUnilateralFall<T extends IKey>(
  keys: readonly T[],
  mostAt: (spanIndex: number) => number,
  options: { readonly pinStart: boolean; readonly pinEnd: boolean } = {
    pinStart: true,
    pinEnd: true,
  },
): readonly T[] {
  const n: number = keys.length;
  if (n < 2) return keys;

  const caps = new Float64Array(n - 1);
  let hasViolation: boolean = false;
  for (let i: number = 0; i < n - 1; ++i) {
    const cap: number = mostAt(i);
    caps[i] = cap;
    if (cap < 0 || cap === Infinity) continue;
    const h: number = keys[i + 1]!.second - keys[i]!.second;
    if (h <= 0) continue;
    const m: number = (keys[i + 1]!.place.y - keys[i]!.place.y) / h;
    const u: number = keys[i]!.rate.y;
    const v: number = keys[i + 1]!.rate.y;
    const a0: number = (6 * m - 4 * u - 2 * v) / h;
    const a1: number = (-6 * m + 2 * u + 4 * v) / h;
    if (a0 < -cap - 1e-9 || a1 < -cap - 1e-9) hasViolation = true;
  }
  if (!hasViolation) return keys;

  const ys = Float64Array.from(keys, ({ place }) => place.y);
  const guide = Float64Array.from(keys, ({ rate }) => rate.y);

  const solveRates = (heights: Float64Array): Float64Array | null => {
    const low = new Float64Array(n).fill(-Infinity);
    const high = new Float64Array(n).fill(Infinity);
    if (options.pinStart) {
      low[0] = guide[0]!;
      high[0] = guide[0]!;
    }
    if (options.pinEnd) {
      low[n - 1] = guide[n - 1]!;
      high[n - 1] = guide[n - 1]!;
    }
    // Backward projection: propagate feasible rate intervals from n-1 down to 0.
    for (let i: number = n - 2; i >= 0; --i) {
      const cap: number = caps[i]!;
      if (cap < 0 || cap === Infinity) continue;
      const h: number = keys[i + 1]!.second - keys[i]!.second;
      if (h <= 0) continue;
      const m: number = (heights[i + 1]! - heights[i]!) / h;
      const d: number = cap * h;
      const nextLo: number = low[i + 1]!;
      const nextHi: number = high[i + 1]!;
      // From 2 u + 4 v >= 6 m - d  =>  u >= (6 m - d - 4 v) / 2 >= (6 m - d - 4 nextHi) / 2
      if (nextHi < Infinity) {
        const boundLo: number = (6 * m - d - 4 * nextHi) / 2;
        if (boundLo > low[i]!) low[i] = boundLo;
      }
      // From 4 u + 2 v <= 6 m + d  =>  u <= (6 m + d - 2 v) / 4 <= (6 m + d - 2 nextLo) / 4
      if (nextLo > -Infinity) {
        const boundHi: number = (6 * m + d - 2 * nextLo) / 4;
        if (boundHi < high[i]!) high[i] = boundHi;
      }
      // Necessary condition combining both inequalities: (6m - d - 4v)/2 <= (6m + d - 2v)/4
      // => 6m - 3d <= 6v => v >= m - d/2 (already enforced symmetrically in forward pass),
      // and eliminating v gives u <= m + d/2!
      const uMaxSelf: number = m + d / 2;
      if (uMaxSelf < high[i]!) high[i] = uMaxSelf;
      if (low[i]! > high[i]! + 1e-12) return null;
      if (low[i]! > high[i]!) {
        const mid = 0.5 * (low[i]! + high[i]!);
        low[i] = mid;
        high[i] = mid;
      }
    }
    if (options.pinStart && (guide[0]! < low[0]! - 1e-12 || guide[0]! > high[0]! + 1e-12))
      return null;

    // Forward pass: pick each rate nearest to `guide[i]` within the coupled feasible interval.
    const out = new Float64Array(n);
    out[0] = Math.min(high[0]!, Math.max(low[0]!, guide[0]!));
    for (let i: number = 1; i < n; ++i) {
      let lo: number = low[i]!;
      let hi: number = high[i]!;
      const cap: number = caps[i - 1]!;
      if (cap < Infinity && cap >= 0) {
        const h: number = keys[i]!.second - keys[i - 1]!.second;
        if (h > 0) {
          const m: number = (heights[i]! - heights[i - 1]!) / h;
          const d: number = cap * h;
          const u: number = out[i - 1]!;
          // 2 u + 4 v >= 6 m - d => v >= (6 m - d - 2 u) / 4
          const vLo: number = (6 * m - d - 2 * u) / 4;
          // 4 u + 2 v <= 6 m + d => v <= (6 m + d - 4 u) / 2
          const vHi: number = (6 * m + d - 4 * u) / 2;
          if (vLo > lo) lo = vLo;
          if (vHi < hi) hi = vHi;
        }
      }
      if (lo > hi + 1e-12) return null;
      if (lo > hi) {
        const mid = 0.5 * (lo + hi);
        lo = mid;
        hi = mid;
      }
      out[i] = Math.min(hi, Math.max(lo, guide[i]!));
    }
    return out;
  };

  // With rates fixed, each span permits a closed interval of displacements.
  // Propagate reachable heights backwards from hard keys. In the forward
  // pass, move a passing key only as far as its feasible interval requires.
  const solveHeights = (): Float64Array | null => {
    const least = new Float64Array(n - 1).fill(-Infinity);
    const most = new Float64Array(n - 1).fill(Infinity);
    const low = ys.slice();
    const high = ys.slice();
    for (let i = n - 2; i >= 0; --i) {
      const h = keys[i + 1]!.second - keys[i]!.second;
      const cap = caps[i]!;
      if (h > 0 && cap >= 0 && cap < Infinity) {
        const u = guide[i]!;
        const v = guide[i + 1]!;
        least[i] = (4 * u + 2 * v - cap * h) * h / 6;
        most[i] = (2 * u + 4 * v + cap * h) * h / 6;
        if (least[i]! > most[i]!) return null;
      }
      const from = low[i + 1]! - most[i]!;
      const to = high[i + 1]! - least[i]!;
      if (i > 0 && keys[i]!.passes) {
        low[i] = from;
        high[i] = to;
      } else if (ys[i]! < from || ys[i]! > to) return null;
    }
    const next = ys.slice();
    for (let i = 1; i < n - 1; ++i) {
      if (!keys[i]!.passes) continue;
      const from = Math.max(low[i]!, next[i - 1]! + least[i - 1]!);
      const to = Math.min(high[i]!, next[i - 1]! + most[i - 1]!);
      if (from > to) return null;
      next[i] = Math.max(from, Math.min(to, ys[i]!));
    }
    return next;
  };

  /**
   * Change passing heights and free rates together as little as the caps allow.
   *
   * The caps are linear in both, so one program finds the least change or proves that there is none. A rate
   * counts by how far it moves its curve at most, which is 4 / 27 of it times the length of the span.
   */
  function solveBoth(): { readonly heights: Float64Array; readonly rates: Float64Array } | null {
    const diagonal: number[] = [];
    const heightOf = new Int32Array(n).fill(-1);
    const rateOf = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; ++i) {
      if (i > 0 && i + 1 < n && keys[i]!.passes) {
        heightOf[i] = diagonal.length;
        diagonal.push(1);
      }
      if ((i === 0 && options.pinStart) || (i + 1 === n && options.pinEnd)) continue;
      const reach = 4 / 27 * Math.max(
        i > 0 ? keys[i]!.second - keys[i - 1]!.second : 0,
        i + 1 < n ? keys[i + 1]!.second - keys[i]!.second : 0,
      );
      if (reach <= 0) continue;
      rateOf[i] = diagonal.length;
      diagonal.push(reach * reach);
    }
    if (diagonal.length === 0) return null;
    const rows: IAutoMovieQuadraticRow[] = [];
    for (let i = 0; i + 1 < n; ++i) {
      const cap = caps[i]!;
      const h = keys[i + 1]!.second - keys[i]!.second;
      if (h <= 0 || cap < 0 || cap === Infinity) continue;
      const slope = 6 / h;
      // What the acceleration at the begin and at the end gains from both heights and both rates.
      for (const [from, to, leaves, comes] of [[-slope, slope, -4, -2], [slope, -slope, 2, 4]] as const) {
        const parts = ([
          [heightOf[i]!, from], [heightOf[i + 1]!, to], [rateOf[i]!, leaves], [rateOf[i + 1]!, comes],
        ] as const).filter(([index]) => index >= 0);
        const now = (from * ys[i]! + to * ys[i + 1]! + leaves * guide[i]! + comes * guide[i + 1]!) / h;
        rows.push({
          indices: parts.map(([index]) => index),
          weights: parts.map(([, weight]) => weight / h),
          lower: -cap - 5e-10 - now,
          upper: null,
        });
      }
    }
    const change = leastUnderRows(diagonal, rows);
    if (change === "none" || change === "undecided") return null;
    const moved = (values: Float64Array, indexOf: Int32Array): Float64Array =>
      values.map((value, i) => indexOf[i]! < 0 ? value : value + change[indexOf[i]!]!);
    return { heights: moved(ys, heightOf), rates: moved(guide, rateOf) };
  }

  function supported(heights: Float64Array, rates: Float64Array): boolean {
    for (let i = 0; i + 1 < n; ++i) {
      const cap = caps[i]!;
      const h = keys[i + 1]!.second - keys[i]!.second;
      if (h <= 0 || cap < 0 || cap === Infinity) continue;
      const m = (heights[i + 1]! - heights[i]!) / h;
      const u = rates[i]!;
      const v = rates[i + 1]!;
      const minimum = Math.min(6 * m - 4 * u - 2 * v, -6 * m + 2 * u + 4 * v) / h;
      if (minimum < -cap - 1e-9) return false;
    }
    return true;
  }

  let solved = solveRates(ys);
  if (!solved && keys.some((key, i) => i > 0 && i + 1 < n && key.passes)) {
    const heights = solveHeights();
    if (heights && supported(heights, guide)) {
      ys.set(heights);
      solved = guide;
    }
  }
  if (solved === null) {
    const both = solveBoth();
    if (both) {
      ys.set(both.heights);
      solved = both.rates;
    }
  }
  if (solved === null || !supported(ys, solved)) return keys;

  let changed: boolean = false;
  const result = keys.map((key, i): T => {
    const nextY: number = ys[i]!;
    const nextRateY: number = solved![i]!;
    if (nextY === key.place.y && nextRateY === key.rate.y) return key;
    changed = true;
    return {
      ...key,
      place: { ...key.place, y: nextY },
      rate: { ...key.rate, y: nextRateY },
    };
  });
  return changed ? result : keys;
}
