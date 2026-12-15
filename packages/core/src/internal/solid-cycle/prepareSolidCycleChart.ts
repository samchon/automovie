import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import type { ISolidCycleWindingEnd } from "./ISolidCycleWindingEnd";
import { solidCycleWindingEnd } from "./solidCycleWindingEnd";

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
  return {
    ends: cycle.chart.map(
      (a: [number, number], index: number): ISolidCycleWindingEnd => {
        const raw: [number, number] =
          cycle.chart[(index + 1) % cycle.chart.length]!;
        return solidCycleWindingEnd(a, raw, period ?? 2 * Math.PI);
      },
    ),
  };
}
