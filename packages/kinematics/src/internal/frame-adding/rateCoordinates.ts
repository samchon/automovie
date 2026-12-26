import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { isRateLimit } from "../schedule-setting/isRateLimit";

/**
 * Match the reported rate limits to the coordinate numbers of their requirements.
 *
 * The report sorts by start and then statement. Rig limits all have statement -1,
 * so ties keep requirement order. Read that order backwards to pop each group in
 * constant time. Printed parts may coincide, even with equal limits at equal times.
 * This also works when a previous answer was read back from a store.
 */
export function rateCoordinates(
  { violations, answers }: AutoMovieKinematicsBaseChecking.IChecked,
): Int32Array {
  const byStart: Map<number, number[]> = new Map();
  for (let i: number = answers.requirements.length - 1; i >= 0; --i) {
    const misses = answers.requirements[i]!.violations;
    for (let j: number = misses.length - 1; j >= 0; --j) {
      const miss = misses[j]!;
      if (!isRateLimit(miss)) continue;
      const { start } = miss.interval;
      const coordinate: number = miss.reads[0]!.coordinates[0]!;
      const group: number[] | undefined = byStart.get(start);
      if (group === undefined) byStart.set(start, [coordinate]);
      else group.push(coordinate);
    }
  }
  return Int32Array.from(violations, (one) =>
    isRateLimit(one) ? (byStart.get(one.interval.start)?.pop() ?? -1) : -1,
  );
}
