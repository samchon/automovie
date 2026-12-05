import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where a line along a unit axis from an offset meets the sphere the target
 * turns on about a joint, both from that joint: the vector that, turned onto the
 * target, aims the line at it. A line that misses the sphere aims along its
 * axis. Ported from ozz-animation `744eb9d`,
 * `src/animation/runtime/ik_aim_job.cc`, `ComputeOffsettedForward`.
 */
export function aimPreparedPoint(
  offset: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  radius: number,
): IAutoMovieVector3 {
  const along: number = AutoMovieEngineVector3.dot(axis, offset);
  const square: number =
    radius * radius -
    (AutoMovieEngineVector3.dot(offset, offset) - along * along);
  return square < 0
    ? axis
    : AutoMovieEngineVector3.add(
        offset,
        AutoMovieEngineVector3.scale(axis, Math.sqrt(square) - along),
      );
}
