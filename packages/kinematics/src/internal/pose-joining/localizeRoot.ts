import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPoseState } from "./IPoseState";

/**
 * Write a root with its velocity in the axes of a link that moves, seven numbers and
 * their rates: the place, then the attitude as a quaternion.
 *
 * The place of the root in the link changes by what is left of its velocity when that of
 * the link at this place is taken away. The rate of the quaternion is half of its product
 * with the turning speed that is left, in the root's own axes.
 *
 * @param frames Place and quaternion of the link in the world, seven numbers.
 * @param velocities Its velocity, then its turning speed in degrees per second, in world
 *   axes, six numbers.
 */
export function localizeRoot(
  root: IAutoMovieResolvedPose.IBody["root"],
  velocity: NonNullable<IAutoMovieResolvedPose.IBody["velocity"]>,
  frames: Float64Array,
  velocities: Float64Array,
  out: IPoseState,
): void {
  const vector = (from: Float64Array, at: number): IAutoMovieVector3 =>
    ({ x: from[at]!, y: from[at + 1]!, z: from[at + 2]! });
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse({
    ...vector(frames, 3),
    w: frames[6]!,
  });
  const away: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    root.position,
    vector(frames, 0),
  );
  const turning: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    vector(velocities, 3),
    AutoMovieGeometryMath.radians(1),
  );
  const place: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    back,
    away,
  );
  const speed: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    back,
    AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.subtract(velocity.linear, vector(velocities, 0)),
      AutoMovieGeometryVector3.cross(turning, away),
    ),
  );
  const attitude: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    back,
    root.rotation,
  );
  const spin: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(root.rotation),
    AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.scale(
        velocity.angular,
        AutoMovieGeometryMath.radians(1),
      ),
      turning,
    ),
  );
  const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    attitude,
    { ...spin, w: 0 },
  );
  out.values.set([
    place.x,
    place.y,
    place.z,
    attitude.x,
    attitude.y,
    attitude.z,
    attitude.w,
  ]);
  out.rates.set([
    speed.x,
    speed.y,
    speed.z,
    change.x / 2,
    change.y / 2,
    change.z / 2,
    change.w / 2,
  ]);
}
