import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePhysicalShapeContactFeatureAtBand,
} from "./preparePhysicalShapeContactFeatureAtBand";

export function preparePhysicalShapeContactFeature(
  shape: IAutoMoviePhysicalShape,
  band: number,
): (
  pose: IAutoMovieRigidTransform,
  direction: IAutoMovieVector3,
) => IAutoMovieVector3[] {
  const feature = preparePhysicalShapeContactFeatureAtBand(shape);
  return (pose, direction) => feature(pose, direction, band);
}
