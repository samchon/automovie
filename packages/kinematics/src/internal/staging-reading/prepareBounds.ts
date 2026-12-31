import type { IReading } from "./IReading";
import { leastDistances } from "./leastDistances";
import { prepareUnsurePass } from "./prepareUnsurePass";

/**
 * Prepare to ask how many seconds a moment lies at least after another one.
 *
 * All open cycles in one reading use its final bounds. New offsets may add moments while counting.
 */
export function prepareBounds(
  reading: IReading,
): (from: number, to: number) => number {
  const isUnsure = prepareUnsurePass(reading.entries);
  const { moments, durations } = reading;
  const doubtful: boolean[] = [];
  const fixed: IReading["durations"] = [];
  let next: number = 0;
  // Cycles mostly share their begin. Keep what leads to two alternating ones, with a number for
  // each moment that was asked from.
  const known = new Map<number, {
    readonly read: (from: number) => number;
    readonly distances: Map<number, number>;
  }>();
  let solver: ReturnType<typeof leastDistances.prepare> | null = null;
  return (from, to) => {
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
    let leading = known.get(to);
    if (leading === undefined) {
      solver ??= leastDistances.prepare(moments, fixed);
      leading = { read: solver.towards(to), distances: new Map() };
      if (known.size === 2) known.delete(known.keys().next().value!);
      known.set(to, leading);
    }
    let distance = leading.distances.get(from);
    if (distance === undefined) {
      distance = leading.read(from);
      leading.distances.set(from, distance);
    }
    return distance;
  };
}
