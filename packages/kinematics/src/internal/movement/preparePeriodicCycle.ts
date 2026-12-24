import type { IAutoMovieMotionCycle as Cycle } from "@automovie/interface";

import type { IPeriodicCycle } from "./IPeriodicCycle";

/** Constant cadence with holds outside the declared interval. */
export function preparePeriodicCycle(
  name: string, start: number, end: number, frequency: number,
  offset: number = 0, feet: readonly Cycle.IFootfall[] = [],
): IPeriodicCycle | null {
  if (!(Number.isFinite(start) && end >= start && Number.isFinite(offset) &&
      frequency > 0 && Number.isFinite(frequency) && Number.isFinite(1 / frequency) &&
      (end === Infinity ||
        Number.isFinite(offset + (end - start) * frequency)))) return null;
  return { name, start, end, frequency, offset, feet };
}
