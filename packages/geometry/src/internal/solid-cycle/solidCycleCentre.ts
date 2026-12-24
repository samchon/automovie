import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


export function solidCycleCentre(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "chart">,
): [number, number] {
  let u: number = 0;
  let v: number = 0;
  for (const p of cycle.chart) {
    u += p[0];
    v += p[1];
  }
  return [u / cycle.chart.length, v / cycle.chart.length];
}
