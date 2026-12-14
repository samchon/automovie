import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePlaceShapeSupport,
} from "../physical-shape/support/preparePlaceShapeSupport";
import {
  prepareReadShapeSupport,
} from "../physical-shape/support/prepareReadShapeSupport";

export function preparePhysicalShapeSupport(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  direction: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const placeAt: ReturnType<typeof preparePlaceShapeSupport> =
    preparePlaceShapeSupport(shape);
  const supportAt: ReturnType<typeof prepareReadShapeSupport> =
    prepareReadShapeSupport(shape);
  return (
    pose: IAutoMovieRigidTransform,
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3 => supportAt(placeAt(pose))(direction);
}
