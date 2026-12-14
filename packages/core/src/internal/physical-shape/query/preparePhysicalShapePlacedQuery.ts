import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalShapeFrame } from "../frame/preparePhysicalShapeFrame";
import type { IPhysicalShapeQuery } from "./IPhysicalShapeQuery";
import { prepareShapeLocalQuery } from "./prepareShapeLocalQuery";

/** Prepare both proximity readings over one geometry and placed frame. */
export function preparePhysicalShapePlacedQuery(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IPhysicalShapeQuery {
  const frameAt = preparePhysicalShapeFrame(shape);
  const query = prepareShapeLocalQuery(shape);
  return (pose) => query(frameAt(pose));
}
