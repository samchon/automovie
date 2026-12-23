import type {
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { spatialDistance } from "../built-route/spatialDistance";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";

/**
 * Compare a route endpoint with its port within the rounding of
 * their coordinates, retaining the original measured gap in the finding.
 */
export function coincident(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  path: string,
  portId: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const gap: number = spatialDistance(point, target);
  if (gap > placeWeldDistance([point, target]))
    out.push(
      "range",
      path,
      `a run must start and end on the ports it joins, but this end stood ${gap} m from port "${portId}"`,
      point,
      gap,
    );
}
