import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";
import type { IAutoMovieVector3 } from "@automovie/interface";

/* Subtract the endpoints now; admission still belongs to the pair read. */
export function prepareClosestSegment(
  start: IAutoMovieVector3,
  end: IAutoMovieVector3,
): IPreparedClosestSegment {
  return {
    start,
    span: { x: end.x - start.x, y: end.y - start.y, z: end.z - start.z },
  };
}
