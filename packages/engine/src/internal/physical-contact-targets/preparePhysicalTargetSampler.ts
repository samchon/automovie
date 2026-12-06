import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalTargetVelocity } from "./readPhysicalTargetVelocity";
import { add } from "../vectors/vector3";
import { prepareSlerp } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

/**
 * Prepare one interval's sampler from copies of its two poses.
 *
 * The velocities and slerp are prepared once; each sample returns
 * independently owned vectors.
 */
export function preparePhysicalTargetSampler(
  before: IAutoMovieRigidTransform,
  after: IAutoMovieRigidTransform,
  rate: number,
): (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult {
  const first: IAutoMovieRigidTransform = {
    position: { ...before.position },
    rotation: { ...before.rotation },
  };
  const last: IAutoMovieRigidTransform = {
    position: { ...after.position },
    rotation: { ...after.rotation },
  };
  const displacement: IAutoMovieVector3 = subtract(
    last.position,
    first.position,
  );
  const {
    velocity,
    angularVelocity,
  }: Pick<IAutoMovieSamplePhysicalTarget.IResult, "velocity" | "angularVelocity"> =
    readPhysicalTargetVelocity(
      displacement,
      first.rotation,
      last.rotation,
      rate,
    );
  const rotate = prepareSlerp(
    first.rotation,
    last.rotation,
  );
  return (ratio: number): IAutoMovieSamplePhysicalTarget.IResult => ({
    pose: {
      position: add(
        first.position,
        scale(displacement, ratio),
      ),
      rotation: rotate(ratio),
    },
    velocity: { ...velocity },
    angularVelocity: { ...angularVelocity },
  });
}
