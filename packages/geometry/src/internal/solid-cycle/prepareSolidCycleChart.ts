
import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import type { ISolidCycleWindingEnd } from "./ISolidCycleWindingEnd";
import { solidCyclePhaseIndex } from "./solidCyclePhaseIndex";
import { solidCycleWindingEnd } from "./solidCycleWindingEnd";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

/** Cache the chart invariants used by either cycle reader. */
export function prepareSolidCycleChart(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart">,
  period: number | undefined,
): ISolidCyclePrepared {
  if (cycle.kind === "hole" || cycle.kind === "island") {
    let uLow: number = Infinity;
    let uHigh: number = -Infinity;
    let vLow: number = Infinity;
    let vHigh: number = -Infinity;
    for (const p of cycle.chart) {
      const u: number = p[0];
      const v: number = p[1];
      if (u < uLow) uLow = u;
      if (u > uHigh) uHigh = u;
      if (v < vLow) vLow = v;
      if (v > vHigh) vHigh = v;
    }
    return {
      span: [vLow, vHigh],
      uBounds: [uLow, uHigh],
    };
  }
  const p: number = period ?? 2 * Math.PI;
  const n: number = cycle.chart.length;
  const ends: Float64Array = new Float64Array(6 * n);
  for (let i: number = 0; i < n; ++i) {
    const a: [number, number] = cycle.chart[i]!;
    const end: ISolidCycleWindingEnd = solidCycleWindingEnd(
      a,
      cycle.chart[(i + 1) % n]!,
      p,
    );
    const k: number = 6 * i;
    ends[k] = a[1];
    ends[k + 1] = end.v;
    ends[k + 2] = end.turn;
    ends[k + 3] = (a[1] + (end.v + end.turn * p)) / 2;
    ends[k + 4] = a[0];
    ends[k + 5] = end.u - a[0];
  }
  return { ends, candidates: solidCyclePhaseIndex(ends, p) };
}
