
import { solidCycleReduce } from "./solidCycleReduce";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

export function solidCycleStation(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "chart">,
  v: number,
  period: number,
): number {
  const n: number = cycle.chart.length;
  const v0: number = cycle.chart[0]![1];
  const span: number = cycle.chart[n - 1]![1] - v0;
  const sense: number = span >= 0 ? 1 : -1;
  const local: number = v0 + sense * solidCycleReduce(sense * (v - v0), period);
  for (let k: number = 0; k < n; k++) {
    const a: [number, number] = cycle.chart[k]!;
    const b: [number, number] =
      k + 1 < n
        ? cycle.chart[k + 1]!
        : [cycle.chart[0]![0], cycle.chart[0]![1] + sense * period];
    if ((local - a[1]) * (local - b[1]) <= 0 && a[1] !== b[1])
      return a[0] + ((local - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
  }
  return cycle.chart[0]![0];
}
