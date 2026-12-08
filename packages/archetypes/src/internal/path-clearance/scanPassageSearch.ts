import type { AutoMovieArchetypePassage } from "../../core/AutoMovieArchetypePassage";
import type { IPassageSearchMinimum } from "./IPassageSearchMinimum";
import type { IPassageSearchPair } from "./IPassageSearchPair";
import { conflictPassageSearch } from "./conflictPassageSearch";
import { edgePassageSearch } from "./edgePassageSearch";
import { leastPassageSearch } from "./leastPassageSearch";

/**
 * One pair's conflicts: each run of instants inside the margin, and each
 * sampled minimum whose refinement dips inside it.
 */
export function scanPassageSearch(
  pair: IPassageSearchPair,
  times: readonly number[],
): AutoMovieArchetypePassage.IConflict[] {
  const slack: number[] = times.map(
    (_: number, k: number): number => pair.sampled(k) - pair.required,
  );
  function below(seconds: number): boolean {
    return pair.at(seconds) - pair.required < 0;
  }
  const found: AutoMovieArchetypePassage.IConflict[] = [];
  const last: number = times.length - 1;
  let k: number = 0;
  while (k <= last) {
    const before: number = times[Math.max(0, k - 1)]!;
    const after: number = times[Math.min(last, k + 1)]!;
    if (slack[k]! < 0) {
      let end: number = k;
      while (end < last && slack[end + 1]! < 0) ++end;
      let deepest: number = k;
      for (let m: number = k + 1; m <= end; ++m)
        if (slack[m]! < slack[deepest]!) deepest = m;
      const enter: number =
        k === 0
          ? times[0]!
          : edgePassageSearch(below, times[k - 1]!, times[k]!);
      const leave: number =
        end === last
          ? times[last]!
          : edgePassageSearch(below, times[end + 1]!, times[end]!);
      const refined: IPassageSearchMinimum = leastPassageSearch(
        pair,
        Math.max(enter, times[Math.max(0, deepest - 1)]!),
        Math.min(leave, times[Math.min(last, deepest + 1)]!),
        {
          seconds: times[deepest]!,
          clearance: slack[deepest]! + pair.required,
        },
      );
      found.push(conflictPassageSearch(pair, enter, leave, refined));
      k = end + 1;
      continue;
    }
    // A sampled minimum: below the instant before it and not above the one
    // after, so a level run is refined once, at its first instant.
    const minimum: boolean =
      (k === 0 || slack[k]! < slack[k - 1]!) &&
      (k === last || slack[k]! <= slack[k + 1]!) &&
      before < after;
    if (!minimum) {
      ++k;
      continue;
    }
    const refined: IPassageSearchMinimum = leastPassageSearch(
      pair,
      before,
      after,
      {
        seconds: times[k]!,
        clearance: slack[k]! + pair.required,
      },
    );
    if (refined.clearance >= pair.required) {
      ++k;
      continue;
    }
    const dip: AutoMovieArchetypePassage.IConflict = conflictPassageSearch(
      pair,
      edgePassageSearch(below, before, refined.seconds),
      edgePassageSearch(below, after, refined.seconds),
      refined,
    );
    found.push(dip);
    while (k <= last && times[k]! <= dip.to) ++k;
  }
  return found;
}
