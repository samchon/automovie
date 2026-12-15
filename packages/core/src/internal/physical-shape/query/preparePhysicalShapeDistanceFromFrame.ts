import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../../physics/dynamics/AutoMovieCorePhysics";
import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";
import { prepareShapeLocalQuery } from "./prepareShapeLocalQuery";

/** Prepare scalar segment readings for an already composed shape frame. */
export function preparePhysicalShapeDistanceFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  frame: IPhysicalShapeFrame,
) => AutoMovieCorePhysics.SegmentDistance {
  const query: ReturnType<typeof prepareShapeLocalQuery> = prepareShapeLocalQuery(
    shape,
  );
  return (frame) => query(frame).distance;
}
