import type { IAutoMovieMotionCycle as Cycle } from "@automovie/interface";

/** Constant cadence with holds outside the declared interval. */
export function preparePeriodicCycle(
  name: string, start: number, end: number, frequency: number,
  offset: number = 0, feet: readonly Cycle.IFootfall[] = [],
): Cycle.IPlanned | null {
  const period: number = 1 / frequency;
  const total: number = offset + (end - start) * frequency;
  if (!(Number.isFinite(start) && end >= start && Number.isFinite(offset) &&
      frequency > 0 && Number.isFinite(frequency) && Number.isFinite(period) &&
      (end === Infinity || Number.isFinite(total)))) return null;
  function turns(time: number): number {
    return offset + (Math.max(start, Math.min(time, end)) - start) * frequency;
  }
  return {
    name, turns,
    phase(time) {
      const n: number = turns(time);
      return n - Math.floor(n);
    },
    count: (time) => Math.floor(turns(time) - offset),
    period: (time) => time >= start && time < end ? period : Infinity,
    when: (n) => n <= offset ? start : n > total ? Infinity : n === total ? end : start + (n - offset) / frequency,
    footfalls: () => feet.map((foot) => ({ ...foot })),
  };
}
