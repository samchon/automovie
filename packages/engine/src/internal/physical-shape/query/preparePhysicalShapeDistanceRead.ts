import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../../physics/AutoMovieEnginePhysics";
import { preparePhysicalShapePlacedQuery } from "./preparePhysicalShapePlacedQuery";

/*
 * Signed distance alone from that same query.
 *
 * The fixed shape, its hull and any bare-round axis are prepared before the
 * parent pose, and the composed frame before the varying world segments. The
 * candidate order, the searched parameter, endpoint comparisons, distance
 * branches and numerical bounds are the contact reading's. Only unobserved
 * final contact fields are omitted.
 * Parameter shape: The fixed admitted shape geometry used by every query.
 */
export function preparePhysicalShapeDistanceRead(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
) => AutoMovieEnginePhysics.ISegmentDistance {
  const at = preparePhysicalShapePlacedQuery(shape);
  return (pose) => at(pose).distance;
}
