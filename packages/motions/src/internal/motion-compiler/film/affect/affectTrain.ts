import type { IAutoMovieRandom } from "@automovie/interface";

import type { IAffectKey } from "./IAffectKey";

/**
 * Pulses at irregular times: the first at a third of the interval, each next
 * after the interval scaled by a seeded draw in 1 ± 0.3. A pulse that starts
 * before the one before it has fallen rises from where that one stands.
 */
export function affectTrain(
  random: IAutoMovieRandom,
  length: number,
  interval: number,
  rise: number,
  fall: number,
): readonly IAffectKey[] {
  const starts: number[] = [];
  for (
    let start: number = interval / 3;
    start + rise < length;
    start += interval * (1 + 0.3 * (2 * random.float(starts.length - 1) - 1))
  )
    starts.push(start);
  return starts.flatMap((start: number, i: number): IAffectKey[] => {
    const before: number = i === 0 ? -Infinity : starts[i - 1]! + rise + fall;
    const next: number = starts[i + 1] ?? length;
    const fallen: number = start + rise + fall;
    const keys: IAffectKey[] = [
      [start + rise, 1],
      fallen < next ? [fallen, 0] : [next, 1 - (next - start - rise) / fall],
    ];
    return before < start ? [[start, 0], ...keys] : keys;
  });
}
