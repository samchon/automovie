import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { linkFrame } from "./linkFrame";

/**
 * Velocity in the world of the point of a link that is at `point` now, metres
 * per second.
 *
 * It is the velocity of the link's origin and the cross product of the turning
 * velocity with the way from the origin to the point. The sample states the
 * turning velocity in degrees per second.
 *
 * @reference MuJoCo da8449a12f4ced1b41fbb8418b863ef437037957 (Apache-2.0),
 *   src/engine/engine_core_util.c, `mj_objectVelocity`, lines 1437 to 1490: the
 *   velocity of an object is moved from the origin to its own place. The formula
 *   is taken and no code.
 * @returns Null when the sample was read without rates.
 */
export function pointVelocity(
  sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
  link: number,
  point: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const { velocities } = sample;
  if (!velocities) return null;
  const at: number = 6 * link;
  const turning: IAutoMovieVector3 = {
    x: AutoMovieGeometryMath.radians(velocities[at + 3]!),
    y: AutoMovieGeometryMath.radians(velocities[at + 4]!),
    z: AutoMovieGeometryMath.radians(velocities[at + 5]!),
  };
  return AutoMovieGeometryVector3.add(
    { x: velocities[at]!, y: velocities[at + 1]!, z: velocities[at + 2]! },
    AutoMovieGeometryVector3.cross(
      turning,
      AutoMovieGeometryVector3.subtract(point, linkFrame(sample, link).position),
    ),
  );
}
