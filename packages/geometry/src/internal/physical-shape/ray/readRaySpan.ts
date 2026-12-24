import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { addScaled } from "../../vectors/vector3/addScaled";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";

/**
 * Read the first contact of a bounded ray from the span of its whole line. A start
 * inside the solid is a contact at once.
 *
 * @param along The ray's unit direction, in the frame of `from`. The normal stays in
 *   the frame of the span.
 */
export function readRaySpan(
  span: IPhysicalShapeRaySpan | undefined,
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  reach: number,
): AutoMovieGeometryPhysicalShapeRay.IContact | undefined {
  if (span === undefined || span.leave < 0 || span.enter > reach)
    return undefined;
  const distance: number = Math.max(0, span.enter);
  return {
    distance,
    point: addScaled(from, along, distance),
    normal: span.normal,
  };
}
