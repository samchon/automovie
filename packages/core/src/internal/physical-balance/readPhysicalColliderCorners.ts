import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeGjkSolid } from "../physical-shape/gjk/preparePhysicalShapeGjkSolid";
import { PHYSICAL_COLLIDER_CORNERS_LOCAL } from "./PHYSICAL_COLLIDER_CORNERS_LOCAL";

/**
 * Read a shape's corner vertices in its segment's frame.
 *
 * A hull's points and a box's eight corners are exact; a rounded shape has
 * none.
 */
export function readPhysicalColliderCorners(
  shape: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] | undefined {
  if (shape.kind === "box" || shape.kind === "hull")
    return preparePhysicalShapeGjkSolid(shape)(PHYSICAL_COLLIDER_CORNERS_LOCAL).points;
  return undefined;
}
