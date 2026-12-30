import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import type { IRoundContact } from "./IRoundContact";
import { prepareAxis } from "./prepareAxis";

/** Prepare a round shape for the closed-form contact of two such shapes. */
export function prepareRoundContact(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  transform = shape.transform,
): IRoundContact {
  const { x, y, z } = transform.position;
  const q = transform.rotation;
  return {
    kind: shape.kind,
    radius: shape.radius,
    offset: Float64Array.of(x, y, z),
    axis: prepareAxis(shape),
    turns: Float64Array.of(q.x, q.y, q.z, q.w),
  };
}
