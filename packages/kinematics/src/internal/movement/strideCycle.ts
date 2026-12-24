import type { IAutoMovieMotionCycle } from "@automovie/interface";

import type { IStrideClock } from "./IStrideClock";
import { routeIndex } from "./routeIndex";

export function strideCycle(
  clock: IStrideClock,
): IAutoMovieMotionCycle.IPlanned & Pick<IStrideClock, "stances"> {
  const { start, end, period, strides } = clock;
  const current = (t: number) => strides[clock.contacts
    ? routeIndex(strides, t, (s) => s.start)
    : 0]!;
  function turns(t: number): number {
    const time = Math.max(start, Math.min(t, end));
    if (!clock.contacts) return (time - start) / period;
    const row = current(time);
    return row.index + (time - row.start) / (row.end - row.start);
  }
  const total: number = turns(end);
  function when(n: number): number {
    if (n <= 0) return start;
    if (!(n <= total)) return Infinity;
    if (n === total) return end;
    if (!clock.contacts) return start + n * period;
    const row = strides[Math.floor(n)]!;
    return row.start + (n - row.index) * (row.end - row.start);
  }
  return {
    name: "stride",
    turns,
    when,
    stances: clock.stances,
    count: (t) => Math.floor(turns(t)),
    phase: (t) => turns(t) % 1,
    period(t) {
      if (!(t >= start && t < end)) return Infinity;
      const row = current(t);
      return clock.contacts ? row.end - row.start : period;
    },
    footfalls: (t) => current(t).footfalls.map((foot) => ({ ...foot })),
  };
}
