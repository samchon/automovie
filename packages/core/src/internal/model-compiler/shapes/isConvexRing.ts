import type { IAutoMovieProfilePoint } from "@automovie/interface";

/** Whether a simple counterclockwise ring never turns clockwise. */
export function isConvexRing(
  points: readonly IAutoMovieProfilePoint[],
): boolean {
  const count: number = points.length;
  return points.every((a: IAutoMovieProfilePoint, i: number): boolean => {
    const b: IAutoMovieProfilePoint = points[(i + 1) % count]!;
    const c: IAutoMovieProfilePoint = points[(i + 2) % count]!;
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) >= 0;
  });
}
