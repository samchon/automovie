import type { IChartPoint } from "./IChartPoint";
import type { IChartRegion } from "./IChartRegion";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";
import { chartPhase } from "./chartPhase";

/** Break ties by increasing turn, then by input triangle order. */
export function locateChartPoint(
  region: IChartRegion,
  u: number,
  phase: number,
): IChartPoint {
  const { period, low, high } = region;
  const v: number = chartPhase(phase, period);
  for (const cap of region.caps) {
    const point: IChartPoint | null = cap(u, v);
    if (point !== null) return point;
  }

  // First corners are within one turn of zero. Their other corners are
  // within another half turn. Extending that strip by half a turn on each
  // side admits at most five copies, each within three shifts of v.
  const first: number = Math.max(-3, Math.ceil((low - v) / period - 0.5));
  const last: number = Math.min(3, Math.floor((high - v) / period + 0.5));
  // When only one copy is in the strip, its distance can rule out the
  // others. Keep an equally near lower turn even at a half-turn endpoint.
  const inside: number = Math.ceil((low - v) / period);
  const unique: boolean = first < last && inside >= first && inside <= last &&
    v + inside * period <= high && v + (inside + 1) * period > high &&
    v + (inside - 1) * period < low;
  let best: INearestSurfacePoint | null = unique
    ? region.nearest([u, v + inside * period, 0])
    : null;
  let chosen: number = inside;
  for (let turn: number = first; turn <= last; ++turn) {
    if (unique && turn === inside) continue;
    const at: number = v + turn * period;
    if (unique && best && Math.max(low - at, at - high) > best.distance)
      continue;
    const found: INearestSurfacePoint | null = region.nearest([u, at, 0]);
    if (found !== null && (best === null || found.distance < best.distance ||
      (found.distance === best.distance && turn < chosen))) {
      best = found;
      chosen = turn;
    }
  }
  return region.point(best!);
}
