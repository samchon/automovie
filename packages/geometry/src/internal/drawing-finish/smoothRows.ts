import type { IAutoMovieVector2 } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { cubicHermiteValue } from "../interpolation/interpolation/cubicHermiteValue";
import { writeMonotoneSlopes } from "../monotone-cubic/writeMonotoneSlopes";
import type { ISectionLoop } from "./ISectionLoop";

/** Add the rows between stations that keep the sides within the drawn deviation of the curves through them. */
export function smoothRows(
  rows: readonly ISectionLoop.IRow[],
): readonly ISectionLoop.IRow[] {
  const n: number = rows.length;
  if (n === 0)
    throw new Error("monotone interpolation needs at least one knot");
  const knots: Float64Array = new Float64Array(n);
  for (let k: number = 0; k < n; ++k) {
    const at: number = rows[k]!.at;
    if (k > 0 && at <= knots[k - 1]!)
      throw new Error(`monotone interpolation knot ${k} does not increase`);
    knots[k] = at;
  }
  const m: number = rows[0]!.ring.length;
  const xs: Float64Array[] = new Array<Float64Array>(m);
  const ys: Float64Array[] = new Array<Float64Array>(m);
  const sx: Float64Array[] = new Array<Float64Array>(m);
  const sy: Float64Array[] = new Array<Float64Array>(m);
  for (let j: number = 0; j < m; ++j) {
    xs[j] = new Float64Array(n);
    ys[j] = new Float64Array(n);
    sx[j] = new Float64Array(n);
    sy[j] = new Float64Array(n);
  }
  for (let k: number = 0; k < n; ++k) {
    const ring = rows[k]!.ring;
    for (let j: number = 0; j < m; ++j) {
      const p: IAutoMovieVector2 = ring[j]!;
      xs[j]![k] = p.x;
      ys[j]![k] = p.y;
    }
  }
  for (let j: number = 0; j < m; ++j) {
    writeMonotoneSlopes(knots, xs[j]!, n, 0, sx[j]!);
    writeMonotoneSlopes(knots, ys[j]!, n, 0, sy[j]!);
  }
  const limitSq: number = DRAWN_DEVIATION * DRAWN_DEVIATION;
  const out: ISectionLoop.IRow[] = [];
  for (let k: number = 0; k < n - 1; ++k) {
    const startAt: number = knots[k]!;
    const h: number = knots[k + 1]! - startAt;
    const cache: (ISectionLoop.IRow | undefined)[] = new Array(GRID + 1);
    const startRing: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(m);
    const endRing: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(m);
    for (let j: number = 0; j < m; ++j) {
      startRing[j] = { x: xs[j]![k]!, y: ys[j]![k]! };
      endRing[j] = { x: xs[j]![k + 1]!, y: ys[j]![k + 1]! };
    }
    cache[0] = { at: startAt, ring: startRing };
    cache[GRID] = { at: knots[k + 1]!, ring: endRing };
    const ringAt = (index: number): ISectionLoop.IRow => {
      const existing = cache[index];
      if (existing !== undefined) return existing;
      const t: number = index / GRID;
      const ring: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(m);
      for (let j: number = 0; j < m; ++j) {
        ring[j] = {
          x: cubicHermiteValue(xs[j]![k]!, sx[j]![k]!, xs[j]![k + 1]!, sx[j]![k + 1]!, h, t),
          y: cubicHermiteValue(ys[j]![k]!, sy[j]![k]!, ys[j]![k + 1]!, sy[j]![k + 1]!, h, t),
        };
      }
      const created: ISectionLoop.IRow = { at: startAt + h * t, ring };
      cache[index] = created;
      return created;
    };
    let parts: number = 1;
    while (parts < MOST && misses(parts, ringAt)) parts *= 2;
    out.push(rows[k]!);
    const step: number = GRID / parts;
    for (let i: number = 1; i < parts; ++i) out.push(ringAt(i * step));
  }
  out.push(rows[n - 1]!);
  return out;

  /** A cubic can cross its chord in the middle, so each quarter is read too. */
  function misses(
    parts: number,
    ringAt: (index: number) => ISectionLoop.IRow,
  ): boolean {
    const step: number = GRID / parts;
    const quarter: number = step / 4;
    for (let i: number = 0; i < parts; ++i) {
      const leftIdx: number = i * step;
      const left = ringAt(leftIdx).ring;
      const right = ringAt(leftIdx + step).ring;
      for (let q: number = 1; q <= 3; ++q) {
        const share: number = q * 0.25;
        const sample = ringAt(leftIdx + q * quarter).ring;
        for (let j: number = 0; j < m; ++j) {
          const from: IAutoMovieVector2 = left[j]!;
          const to: IAutoMovieVector2 = right[j]!;
          const point: IAutoMovieVector2 = sample[j]!;
          const wide: number = point.x - (from.x + (to.x - from.x) * share);
          const high: number = point.y - (from.y + (to.y - from.y) * share);
          if (wide * wide + high * high > limitSq) return true;
        }
      }
    }
    return false;
  }
}

/** Most parts of the way from one station to the next. */
const MOST: number = 32;

/** Dyadic grid covering quarters of every subdivision level up to MOST. */
const GRID: number = 4 * MOST;
