
import { prepareSolidCycleChart } from "./prepareSolidCycleChart";
import { solidCycleReadPolyline } from "./solidCycleReadPolyline";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

/** Prepare repeated reads of a polygonal cycle. */
export function solidCyclePreparePolyline(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart">,
  period: number | undefined,
): (u: number, v: number) => boolean {
  const prepared = prepareSolidCycleChart(cycle, period);
  return (u, v) => solidCycleReadPolyline(cycle, u, v, period, prepared);
}
