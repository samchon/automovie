import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import type { IBodyChanges } from "./IBodyChanges";

/**
 * List the seconds in which something that an answer reads moves otherwise than before, by its body.
 *
 * The seconds of one body rise and do not touch each other. Many coordinates of a body change together,
 * so they are far fewer than its curves.
 *
 * @param reads Everything whose movement can change the answer.
 */
export function changesOfReads(
  changes: readonly IBodyChanges[],
  reads: readonly IAutoMovieResolvedPart.IUnknown[],
): readonly { readonly body: number; readonly intervals: readonly IAutoMovieMotionInterval[] }[] {
  return reads.flatMap((
    { body, root, coordinates }: IAutoMovieResolvedPart.IUnknown,
  ) => {
    const own: IBodyChanges = changes[body]!;
    const found: IAutoMovieMotionInterval[] = root ? [...own.root] : [];
    for (const coordinate of coordinates)
      found.push(...own.coordinates[coordinate]!);
    if (found.length === 0) return [];
    found.sort((a, b): number => a.start - b.start);
    const intervals: IAutoMovieMotionInterval[] = [];
    for (const one of found) {
      const before: IAutoMovieMotionInterval | undefined = intervals.at(-1);
      if (before === undefined || before.end < one.start) intervals.push(one);
      else if (before.end < one.end)
        intervals[intervals.length - 1] = { start: before.start, end: one.end };
    }
    return [{ body, intervals }];
  });
}
