import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** Merge the two ordered partitions, keeping only cuts not shared by both. */
export function changedBoundaries(
  { phases: before }: AutoMovieKinematicsStepPlaying.ITimed["schedule"],
  { phases: after }: AutoMovieKinematicsStepPlaying.ITimed["schedule"],
): readonly number[] {
  if (before === after) return [];
  const cuts: number[] = [];
  const begin = before[0]?.interval.start;
  const next = after[0]?.interval.start;
  if (!Object.is(begin, next)) {
    if (begin !== undefined) cuts.push(begin);
    if (next !== undefined) cuts.push(next);
  }
  let i: number = 0;
  let j: number = 0;
  while (i < before.length && j < after.length) {
    const a: number = before[i]!.interval.end;
    const b: number = after[j]!.interval.end;
    if (!Object.is(a, b)) cuts.push(Math.min(a, b));
    if (a <= b) ++i;
    if (b <= a) ++j;
  }
  for (; i < before.length; ++i) cuts.push(before[i]!.interval.end);
  for (; j < after.length; ++j) cuts.push(after[j]!.interval.end);
  return Object.is(begin, next) ? cuts : cuts.sort((a, b) => a - b);
}
