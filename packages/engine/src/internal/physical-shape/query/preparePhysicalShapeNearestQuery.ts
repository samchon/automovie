import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePhysicalShapeNearest,
} from "@automovie/interface";

import { preparePhysicalShapePlacedQuery } from "./preparePhysicalShapePlacedQuery";
import { preparePhysicalShapeQueryWidening } from "./preparePhysicalShapeQueryWidening";

/**
 * Prepare a shape's full world contact reading of a segment.
 *
 * Distance, surface point, normal and segment point come together; `taper`
 * widens the segment by its endpoint radii. World vectors are fresh.
 */
export function preparePhysicalShapeNearestQuery(
  shape: IAutoMoviePhysicalShape,
  taper?: readonly [number, number],
): (
  pose: IAutoMovieRigidTransform,
) => (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMoviePhysicalShapeNearest.IResult {
  const at = preparePhysicalShapePlacedQuery(shape);
  const widening =
    taper === undefined ? undefined : preparePhysicalShapeQueryWidening(taper);
  return (pose) => {
    const { nearest } = at(pose);
    return (a, b) => nearest(a, b, widening);
  };
}
