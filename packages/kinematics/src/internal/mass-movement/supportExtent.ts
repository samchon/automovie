import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Scale moments by the longest lever arm, using one metre when all arms vanish. */
export function supportExtent(corners: readonly IAutoMovieVector3[], about: IAutoMovieVector3): number {
  let length: number = 0;
  for (const corner of corners) length = Math.max(length, AutoMovieGeometryVector3.distance(corner, about));
  return length || 1;
}
