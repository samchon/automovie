import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Produce fresh points translated by `-by`.
 *
 * @param points Shape-local points, metres.
 * @param by The offset subtracted from every point, metres.
 * @returns The translated points, each `point - by` by component.
 */
export function shiftPhysicalHullPoints(
  points: readonly IAutoMovieVector3[],
  by: IAutoMovieVector3,
): IAutoMovieVector3[] {
  const moved: IAutoMovieVector3[] = points.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x - by.x,
      y: point.y - by.y,
      z: point.z - by.z,
    }),
  );
  return moved;
}
