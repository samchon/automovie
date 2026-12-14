import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import type { IRoundContact } from "./IRoundContact";
import { prepareAxis } from "./prepareAxis";

/*
 * The closed-form contact of two round shapes. Where the cores meet, no
 * direction is nearest: crossing axes take their common perpendicular, turned
 * from the first centre toward the second, and otherwise the first capsule's
 * local X axis, or the first sphere's, which is perpendicular to every capsule
 * axis it lies along, as `physicalShapeNearest` chooses for a core it meets.
 */
export function prepareRoundContact(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  frame: ReturnType<typeof preparePhysicalShapeFrame> =
    preparePhysicalShapeFrame(shape),
): IRoundContact {
  return {
    kind: shape.kind,
    radius: shape.radius,
    axis: prepareAxis(shape),
    frame,
  };
}
