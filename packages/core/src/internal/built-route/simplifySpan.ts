import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  preparePointSegmentSquaredLength,
} from "../segment-geometry/pointSegmentParameter/preparePointSegmentSquaredLength";

/** Split a route span until each retained shortcut is admitted. */
export function simplifySpan(
  points: readonly IAutoMovieVector3[],
  start: number,
  end: number,
  epsilon: number,
  shortcut: (a: IAutoMovieVector3, b: IAutoMovieVector3) => boolean,
  kept: number[],
): void {
  if (end - start < 2) return;
  const a: IAutoMovieVector3 = points[start]!;
  const b: IAutoMovieVector3 = points[end]!;
  const distance: (point: IAutoMovieVector3) => number =
    preparePointSegmentSquaredLength(a, b);
  let farthest: number = start;
  let squared: number = 0;
  for (let index: number = start + 1; index < end; ++index) {
    const offset: number = distance(points[index]!);
    if (offset > squared) {
      farthest = index;
      squared = offset;
    }
  }
  if (squared <= epsilon * epsilon && shortcut(a, b)) return;
  const split: number = farthest === start ? start + 1 : farthest;
  simplifySpan(points, start, split, epsilon, shortcut, kept);
  kept.push(split);
  simplifySpan(points, split, end, epsilon, shortcut, kept);
}
