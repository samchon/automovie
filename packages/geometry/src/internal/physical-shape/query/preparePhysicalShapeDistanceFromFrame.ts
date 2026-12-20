import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieGeometryPhysics } from "../../../physics/dynamics/AutoMovieGeometryPhysics";
import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";
import { prepareShapeLocalQuery } from "./prepareShapeLocalQuery";

/** Prepare scalar segment readings for an already composed shape frame. */
export function preparePhysicalShapeDistanceFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  frame: IPhysicalShapeFrame,
) => AutoMovieGeometryPhysics.SegmentDistance {
  const query: ReturnType<typeof prepareShapeLocalQuery> = prepareShapeLocalQuery(
    shape,
  );
  return (frame) => query(frame).distance;
}
