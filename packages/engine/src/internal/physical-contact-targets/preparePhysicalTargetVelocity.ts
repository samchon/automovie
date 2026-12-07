import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { readPhysicalTargetVelocity } from "./readPhysicalTargetVelocity";
import { subtract } from "../vectors/vector3";

/** Prepare an interval's constant velocities where both poses are already known. */
export function preparePhysicalTargetVelocity(
  rate: number,
): (
  before: IAutoMovieRigidTransform,
  after: IAutoMovieRigidTransform,
) => Pick<IAutoMovieSamplePhysicalTarget.IResult, "velocity" | "angularVelocity"> {
  return (
    before: IAutoMovieRigidTransform,
    after: IAutoMovieRigidTransform,
  ): Pick<IAutoMovieSamplePhysicalTarget.IResult, "velocity" | "angularVelocity"> =>
    readPhysicalTargetVelocity(
      subtract(after.position, before.position),
      before.rotation,
      after.rotation,
      rate,
    );
}
