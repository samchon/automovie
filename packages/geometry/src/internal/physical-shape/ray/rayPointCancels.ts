import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An unrefined line is parallel to one coordinate axis. If adding its
 * travel to the starting coordinate loses a leading bit, recover the
 * point from the unrounded crossing instead.
 */
export function rayPointCancels(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  travel: number,
): boolean {
  const start: number = along.x !== 0 ? from.x : along.y !== 0 ? from.y : from.z;
  const step: number = (along.x || along.y || along.z) * travel;
  return Math.abs(start + step) < Math.max(Math.abs(start), Math.abs(step)) / 2;
}
