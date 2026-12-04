import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePhysicalShapeNearest,
} from "@automovie/interface";

import { preparePhysicalShapePlacedQuery } from "./preparePhysicalShapePlacedQuery";
import { preparePhysicalShapeQueryWidening } from "./preparePhysicalShapeQueryWidening";

/*
 * Full world contact reading of the shared shape-proximity computation.
 *
 * The admitted shape, its parent pose, world segment ends and optional endpoint
 * radii produce distance, surface point, normal and segment point together.
 * physicalShapeNearest selects this mode. Searched segments take their ordered
 * scalar evaluations and one final reading; world vectors are fresh.
 * Parameter shape: The fixed admitted shape geometry used by every query.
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
