import type {
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtSpaceSubtree } from "./builtSpaceSubtree";
import { AutoMovieGeometryBuiltSpaceObservationOperations as SharedBuiltSpaceObservation } from "@automovie/geometry";
const prepareBuiltSpaceContainment = SharedBuiltSpaceObservation.prepareBuiltSpaceContainment;

/** Bind each descendant once, preserving declaration order and lazy geometry. */
export function prepareSpaceSubtreeContainment(
  spaces: readonly IAutoMovieBuiltSpace[],
  root: string,
): (point: IAutoMovieVector3) => boolean {
  const included: Set<string> = new Set(builtSpaceSubtree(spaces, root));
  const queries: Array<(point: IAutoMovieVector3) => boolean> = [];
  for (const space of spaces)
    if (included.has(space.id))
      queries.push(prepareBuiltSpaceContainment(space));
  return (point: IAutoMovieVector3): boolean => {
    for (const contains of queries) if (contains(point)) return true;
    return false;
  };
}
