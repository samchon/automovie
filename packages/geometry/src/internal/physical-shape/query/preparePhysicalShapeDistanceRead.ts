import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysics } from "../../../physics/dynamics/AutoMovieGeometryPhysics";
import { preparePhysicalShapePlacedQuery } from "./preparePhysicalShapePlacedQuery";

/**
 * Prepare a shape's signed segment distance alone.
 *
 * Shares the contact reading's search, comparisons and bounds; only the
 * unread contact fields are omitted.
 */
export function preparePhysicalShapeDistanceRead(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
) => AutoMovieGeometryPhysics.SegmentDistance {
  const at = preparePhysicalShapePlacedQuery(shape);
  return (pose) => at(pose).distance;
}
