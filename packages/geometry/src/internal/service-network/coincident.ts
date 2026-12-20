import type {
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { spatialDistance } from "../built-route/spatialDistance";
import { ENDPOINT_EPSILON } from "./ENDPOINT_EPSILON";

/**
 * Compare a route endpoint with its port using the declared micrometre
 * tolerance, retaining the original measured gap in the finding.
 */
export function coincident(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  path: string,
  portId: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const gap: number = spatialDistance(point, target);
  if (gap > ENDPOINT_EPSILON)
    out.push(
      "range",
      path,
      `a run must start and end on the ports it joins, but this end stood ${gap} m from port "${portId}"`,
      point,
      gap,
    );
}
