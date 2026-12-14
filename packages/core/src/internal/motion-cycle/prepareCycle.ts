import type { IAutoMovieMotionCycle } from "@automovie/interface";

import type { IReader } from "./IReader";

/**
 * The published cycle from its turns: the phase is their fractional part, and
 * the completed cycles count the wraps through 0 since the start.
 */
export function prepareCycle(
  name: string,
  offset: number,
  footfalls: readonly IAutoMovieMotionCycle.IFootfall[],
  reader: IReader,
): IAutoMovieMotionCycle.IPlanned {
  const base: number = Math.floor(offset);
  return {
    name,
    turns: reader.turns,
    when: reader.when,
    period: reader.period,
    phase: (t: number): number => {
      const turns: number = reader.turns(t);
      return turns - Math.floor(turns);
    },
    count: (t: number): number => Math.floor(reader.turns(t)) - base,
    footfalls: (): readonly IAutoMovieMotionCycle.IFootfall[] => footfalls,
  };
}
