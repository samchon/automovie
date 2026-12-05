import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { readPhysicalTargetVelocity } from "./readPhysicalTargetVelocity";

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
      AutoMovieEngineVector3.subtract(after.position, before.position),
      before.rotation,
      after.rotation,
      rate,
    );
}
