import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import { solidCycleOn } from "./solidCycleOn";
import { solidCycleRead } from "./solidCycleRead";
import { solidCycleSpan } from "./solidCycleSpan";
import { solidCycleWindingEnd } from "./solidCycleWindingEnd";

export function solidCyclePrepare(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart" | "along">,
  period: number | undefined,
): (u: number, v: number) => boolean {
  const curve: ((v: number) => number) | undefined = cycle.along;
  const prepared: ISolidCyclePrepared =
    cycle.kind === "hole" || cycle.kind === "island"
      ? { span: solidCycleSpan(cycle) }
      : {
          ends: cycle.chart.map(
            (a: [number, number], k: number): [number, number, number] => {
              const raw: [number, number] =
                cycle.chart[(k + 1) % cycle.chart.length]!;
              return solidCycleWindingEnd(a, raw, period ?? 2 * Math.PI);
            },
          ),
          ...(curve === undefined
            ? {}
            : {
                on: cycle.chart.map(
                  (a: [number, number], k: number): boolean =>
                    solidCycleOn(curve, a, cycle.chart[(k + 1) % cycle.chart.length]!),
                ),
              }),
        };
  return (u: number, v: number): boolean =>
    solidCycleRead(cycle, u, v, period, prepared);
}
