import type { IAutoMovieMotionLegged as Legged } from "@automovie/interface";

import type { IStrideClock } from "./IStrideClock";

export function publishFootfalls(clock: IStrideClock): Legged.IPlan {
  const { start, end, period, strides, stances, instants } = clock;
  function turns(t: number): number {
    return (Math.max(start, Math.min(t, end)) - start) / period;
  }
  return {
    ...structuredClone({ strides, stances, instants }),
    cycle: {
      name: "stride", turns, when: (n) => start + n * period,
      count: (t) => Math.floor(turns(t)),
      phase: (t) => turns(t) % 1,
      period: () => period,
      footfalls: () => strides[0]!.footfalls.map((foot) => ({ ...foot })),
    },
  };
}
