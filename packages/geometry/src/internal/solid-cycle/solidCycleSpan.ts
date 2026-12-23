import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


/**
 * Read a hole's or island's lowest and highest unwrapped phase.
 *
 * An empty chart gives `[Infinity, -Infinity]`. Such a cycle bounds one
 * disc, whose per-period images do not overlap, so a point is inside when
 * one of its images within the span is. A cycle wider than a period has two
 * images within the span near either end, only one inside.
 */
export function solidCycleSpan(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "chart">,
): [number, number] {
  let low: number = Infinity;
  let high: number = -Infinity;
  // Each point's coordinates are read once, `u` then `v`, as `centre` reads them.
  for (const p of cycle.chart) {
    void p[0];
    const v: number = p[1];
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  return [low, high];
}
