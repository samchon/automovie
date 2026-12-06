import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePhysicalShapeNearestQuery,
} from "../physical-shape/query/preparePhysicalShapeNearestQuery";

export function preparePhysicalShapeNearest(
  shape: IAutoMoviePhysicalShape,
  taper?: readonly [number, number],
): (
  pose: IAutoMovieRigidTransform,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMoviePhysicalShapeNearest.IResult {
  const nearestAt: ReturnType<
    typeof preparePhysicalShapeNearestQuery
  > = preparePhysicalShapeNearestQuery(shape, taper);
  return (
    pose: IAutoMovieRigidTransform,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMoviePhysicalShapeNearest.IResult => nearestAt(pose)(a, b);
}
