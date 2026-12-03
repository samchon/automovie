import type { IAutoMovieMotionClockInstant } from "@automovie/interface";

import { SURFACE_SWIM_CYCLE_PULL } from "./SURFACE_SWIM_CYCLE_PULL";

export function surfaceSwimCycleInstants(
  prone: boolean,
  cycles: number,
  period: number,
  lag: number,
): IAutoMovieMotionClockInstant[] {
  const instants: IAutoMovieMotionClockInstant[] = [];
  for (let i: number = 0; i < cycles; i++)
    if (prone)
      instants.push(
        { name: `entryRight${i + 1}`, time: i * period },
        { name: `entryLeft${i + 1}`, time: (i + lag) * period },
        {
          name: `breath${i + 1}`,
          time:
            (i + SURFACE_SWIM_CYCLE_PULL + (1 - SURFACE_SWIM_CYCLE_PULL) / 2) *
            period,
        },
      );
    else instants.push({ name: `cycle${i + 1}`, time: i * period });
  return [...instants, { name: "relax", time: cycles * period }];
}
