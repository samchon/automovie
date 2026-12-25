import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import type { IRoundContact } from "./IRoundContact";
import { prepareAxis } from "./prepareAxis";

/** Prepare a round shape for the closed-form contact of two such shapes. */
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
