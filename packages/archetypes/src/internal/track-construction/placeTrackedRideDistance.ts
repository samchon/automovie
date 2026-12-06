import type { IAutoMovieTrackedRide } from "@automovie/interface";

/**
 * The endpoint of a closed path owns the same platform and anchor as its
 * start.
 *
 * @param path The ride's prepared path.
 * @param distance A distance along it, metres.
 * @returns The distance, with a closed path's end folded onto its start.
 */
export function placeTrackedRideDistance(
  path: IAutoMovieTrackedRide["path"],
  distance: number,
): number {
  return path.closed && distance === path.length ? 0 : distance;
}
