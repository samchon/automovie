import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import { withGeometryWarnings } from "../geometry-result/withGeometryWarnings";
import { prepareSolidCycleChart } from "./prepareSolidCycleChart";
import { solidCycleOn } from "./solidCycleOn";
import { solidCycleRead } from "./solidCycleRead";

/** Cache the exact winding segments for repeated queries on one chart. */
export function solidCyclePrepare(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart" | "along">,
  period: number | undefined,
): IAutoMovieResult<(u: number, v: number) => ReturnType<typeof solidCycleRead>, IAutoMovieGeometryError, null> {
  const prepared = prepareSolidCycleChart(cycle, period);
  const curve = cycle.along;
  const warnings: IAutoMovieGeometryError[] = [];
  if (curve !== undefined && prepared.ends !== undefined) {
    const on: boolean[] = [];
    for (const [index, a] of cycle.chart.entries()) {
      const checked = solidCycleOn(
        curve,
        a,
        cycle.chart[(index + 1) % cycle.chart.length]!,
      );
      if (!checked.success)
        return withGeometryWarnings<typeof read>(warnings, checked);
      if (checked.warnings !== undefined) warnings.push(...checked.warnings);
      on.push(checked.value);
    }
    prepared.on = on;
  }
  function read(u: number, v: number): ReturnType<typeof solidCycleRead> {
    return solidCycleRead(cycle, u, v, period, prepared);
  }
  return warnings.length === 0
    ? { success: true, value: read }
    : { success: true, value: read, warnings };
}
