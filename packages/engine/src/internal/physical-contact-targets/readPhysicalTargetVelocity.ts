import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * Read a target interval's constant world-space velocities.
 *
 * The angular velocity is the shortest-arc rotation vector of the interval's
 * relative rotation, scaled by the rate.
 */
export function readPhysicalTargetVelocity(
  displacement: IAutoMovieVector3,
  first: IAutoMovieRigidTransform["rotation"],
  last: IAutoMovieRigidTransform["rotation"],
  rate: number,
): Pick<IAutoMovieSamplePhysicalTarget.IResult, "velocity" | "angularVelocity"> {
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    displacement,
    rate,
  );
  const delta: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      last,
      AutoMovieEngineQuaternion.inverse(first),
    );
  const sign: number = delta.w < 0 ? -1 : 1;
  const norm: number = Math.hypot(delta.x, delta.y, delta.z);
  const scale: number =
    norm < 1e-12
      ? 2 * sign * rate
      : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign * rate) / norm;
  const angularVelocity: IAutoMovieVector3 = {
    x: delta.x * scale,
    y: delta.y * scale,
    z: delta.z * scale,
  };
  return { velocity, angularVelocity };
}
