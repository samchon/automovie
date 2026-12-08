import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../../physics/AutoMovieEnginePhysics";
import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";
import { prepareShapeLocalQuery } from "./prepareShapeLocalQuery";

/** Prepare scalar segment readings for an already composed shape frame. */
export function preparePhysicalShapeDistanceFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  frame: IPhysicalShapeFrame,
) => AutoMovieEnginePhysics.ISegmentDistance {
  const query: ReturnType<typeof prepareShapeLocalQuery> = prepareShapeLocalQuery(
    shape,
  );
  return (frame) => query(frame).distance;
}
