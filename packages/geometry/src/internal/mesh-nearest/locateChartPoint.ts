import type { IChartPoint } from "./IChartPoint";
import type { IChartRegion } from "./IChartRegion";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";
import { chartPhase } from "./chartPhase";

/** Find the nearest copy in increasing turn order, then input triangle order. */
export function locateChartPoint(region: IChartRegion, u: number, phase: number): IChartPoint {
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
  let best: INearestSurfacePoint | null = null;
  for (let turn: number = first; turn <= last; ++turn) {
    const found: INearestSurfacePoint | null = region.nearest([u, v + turn * period, 0]);
    if (found !== null && (best === null || found.distance < best.distance)) best = found;
  }
  return region.point(best!);
}
