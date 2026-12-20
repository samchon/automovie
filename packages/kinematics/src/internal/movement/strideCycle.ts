import type { IAutoMovieMotionCycle } from "@automovie/interface";

import type { IStrideClock } from "./IStrideClock";

export function strideCycle(
  clock: IStrideClock,
): IAutoMovieMotionCycle.IPlanned & Pick<IStrideClock, "stances"> {
  const { start, end, period, strides } = clock;
  const total: number = (end - start) / period;
  function turns(t: number): number {
    return (Math.max(start, Math.min(t, end)) - start) / period;
  }
  return {
    name: "stride", turns, stances: clock.stances,
    when: (n) => n <= 0 ? start : n > total ? Infinity : n === total ? end : start + n * period,
    count: (t) => Math.floor(turns(t)),
    phase: (t) => turns(t) % 1,
    period: (t) => t >= start && t < end ? period : Infinity,
    footfalls: () => strides[0]!.footfalls.map((foot) => ({ ...foot })),
  };
}
