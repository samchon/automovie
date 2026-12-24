import type { IAutoMovieVector3 } from "@automovie/interface";

/** The centre of the points' bounds. Null without a point. */
export function regionCentre(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 | null {
  if (!points.length) return null;
  function centre(axis: "x" | "y" | "z"): number {
    const values: number[] = points.map((point): number => point[axis]);
    return Math.min(...values) / 2 + Math.max(...values) / 2;
  }
  return { x: centre("x"), y: centre("y"), z: centre("z") };
}
