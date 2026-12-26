import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3";

/** The part of a planar convex polygon behind a plane, over which each point has a height. */
export function cutLoopBehind(
  loop: readonly IAutoMovieVector3[],
  height: (point: IAutoMovieVector3) => number,
): IAutoMovieVector3[] {
  const heights: number[] = loop.map(height);
  const kept: IAutoMovieVector3[] = [];
  for (const [i, point] of loop.entries()) {
    const next: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
    const here: number = heights[i]!;
    const there: number = heights[(i + 1) % loop.length]!;
    if (here <= 0) kept.push(point);
    if (here * there < 0)
      kept.push(addScaled(point, addScaled(next, point, -1), here / (here - there)));
  }
  return kept;
}
