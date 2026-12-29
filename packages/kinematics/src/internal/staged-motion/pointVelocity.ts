import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * World velocity of the point on a link currently at `point`, metres per second.
 *
 * Transfers the link origin velocity by `w x (point - origin)`, converting angular velocity
 * from the sample's degrees per second to radians per second. Returns `null` when the sample
 * was read without rates.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): rigid-body point velocity transfer
 */
export function pointVelocity(
  sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
  link: number,
  point: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const { frames, velocities } = sample;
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
      {
        x: point.x - frames[7 * link]!,
        y: point.y - frames[7 * link + 1]!,
        z: point.z - frames[7 * link + 2]!,
      },
    ),
  );
}
