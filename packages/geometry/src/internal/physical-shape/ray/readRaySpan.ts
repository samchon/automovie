import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { addScaled } from "../../vectors/vector3/addScaled";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { rayCrossing } from "./rayCrossing";

/**
 * Read the first contact of a bounded ray from the span of its whole line. A start
 * inside the solid is a contact at once.
 *
 * @param along The ray's direction, in the frame of `from`. The normal stays in
 *   the frame of the span.
 */
export function readRaySpan(
  span: IPhysicalShapeRaySpan | undefined,
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  reach: number,
): AutoMovieGeometryPhysicalShapeRay.IContact | undefined {
  if (span === undefined || span.behind || span.leave < 0) return undefined;
  if (span.entry) {
    const hit = rayCrossing(from, along, span.entry, reach, false);
    return hit && { ...hit, normal: span.normal };
  }
  if (span.enter > reach) return undefined;
  const distance: number = Math.max(0, span.enter);
  return {
    distance,
    point: addScaled(from, along, distance),
    normal: span.normal,
  };
}
