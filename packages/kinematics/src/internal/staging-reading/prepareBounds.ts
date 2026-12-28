import type { IReading } from "./IReading";
import { leastDistances } from "./leastDistances";
import { prepareUnsurePass } from "./prepareUnsurePass";

/** All open cycles in one reading use its final bounds. New offsets may add moments while counting. */
export function prepareBounds(
  reading: IReading,
): (
  until: number,
) => Float64Array {
  const isUnsure = prepareUnsurePass(reading.entries);
  const { moments, durations } = reading;
  const doubtful: boolean[] = [];
  const fixed: IReading["durations"] = [];
  let next: number = 0;
  // Keep two alternating bounds without retaining one distance table per stop.
  const known = new Map<number, Float64Array>();
  let solver: ((from: number) => Float64Array) | null = null;
  return (until) => {
    if (doubtful.length !== moments.length || next !== durations.length) {
      for (let i = doubtful.length; i < moments.length; ++i)
        doubtful.push(isUnsure(moments[i]!.statement));
      for (; next < durations.length; ++next) {
        const duration = durations[next]!;
        if (
          !doubtful[duration.from] &&
          !doubtful[duration.to] &&
          !isUnsure(duration.statement)
        )
          fixed.push(duration);
      }
      known.clear();
      solver = null;
    }
    const previous = known.get(until);
    if (previous) return previous;
    if (solver === null) solver = leastDistances.prepare(moments, fixed);
    const distances = solver(until);
    if (known.size === 2) known.delete(known.keys().next().value!);
    known.set(until, distances);
    return distances;
  };
}
