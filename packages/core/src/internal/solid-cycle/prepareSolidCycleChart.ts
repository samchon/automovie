import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import { solidCycleSpan } from "./solidCycleSpan";
import { solidCycleWindingEnd } from "./solidCycleWindingEnd";

/** Cache the chart invariants used by either cycle reader. */
export function prepareSolidCycleChart(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart">,
  period: number | undefined,
): ISolidCyclePrepared {
  return cycle.kind === "hole" || cycle.kind === "island"
    ? { span: solidCycleSpan(cycle) }
    : {
        ends: cycle.chart.map((a, index) => {
          const raw = cycle.chart[(index + 1) % cycle.chart.length]!;
          return solidCycleWindingEnd(a, raw, period ?? 2 * Math.PI);
        }),
      };
}
