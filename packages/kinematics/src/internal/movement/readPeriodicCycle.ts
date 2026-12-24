import type { IAutoMovieMotionCycle as Cycle } from "@automovie/interface";

import type { IPeriodicCycle } from "./IPeriodicCycle";

/** Prepare the reader of one admitted cycle. */
export function readPeriodicCycle(
  { name, start, end, frequency, offset, feet }: IPeriodicCycle,
): Cycle.IPlanned {
  const period: number = 1 / frequency;
  const total: number = offset + (end - start) * frequency;
  function turns(time: number): number {
    return offset + (Math.max(start, Math.min(time, end)) - start) * frequency;
  }
  return {
    name,
    turns,
    phase(time) {
      const n: number = turns(time);
      return n - Math.floor(n);
    },
    count: (time) => Math.floor(turns(time) - offset),
    period: (time) => time >= start && time < end ? period : Infinity,
    when: (n) =>
      n <= offset
        ? start
        : n > total
          ? Infinity
          : n === total
            ? end
            : start + (n - offset) / frequency,
    footfalls: () => feet.map((foot) => ({ ...foot })),
  };
}
