import type { IAutoMovieVector3 } from "@automovie/interface";

import { routePointAt } from "../../built-connector/routePointAt";

/**
 * The ends of equal runs along a line of straight pieces.
 *
 * Follows `resample_path` of trimesh `b185452cfb` (`trimesh/path/traversal.py`),
 * which leaves out the line's own corners, so a run over a corner cuts it.
 *
 * @param runs Run from the line's start to each of its points, metres, rising.
 * @param length Run to divide, from the start on, metres.
 * @returns One point more than `segments`.
 * @throws {Error} If `segments` is no positive whole number.
 */
export function divideModelRoute(
  points: readonly IAutoMovieVector3[],
  runs: readonly number[],
  length: number,
  segments: number,
): IAutoMovieVector3[] {
  if (!Number.isInteger(segments) || segments < 1)
    throw new Error(`its ${segments} segments are no positive whole number`);
  return Array.from(
    { length: segments + 1 },
    (_: unknown, k: number): IAutoMovieVector3 =>
      routePointAt(points, runs, (length * k) / segments),
  );
}
