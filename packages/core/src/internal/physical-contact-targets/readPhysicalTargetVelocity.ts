import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, multiply } from "../rotation/quaternion";
import { rotationVectorLog } from "../rotation/rotationVectorLog";
import { scale as scaleVector3 } from "../vectors/vector3";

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
  const velocity: IAutoMovieVector3 = scaleVector3(displacement, rate);
  const angularVelocity: IAutoMovieVector3 = scaleVector3(
    rotationVectorLog(multiply(last, inverse(first))),
    rate,
  );
  return { velocity, angularVelocity };
}
