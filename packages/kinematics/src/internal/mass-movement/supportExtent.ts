import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Scale moments by the longest lever arm, using one metre when all arms vanish. */
export function supportExtent(corners: readonly Vector[], about: Vector): number {
  let length: number = 0;
  for (const corner of corners) length = Math.max(length, V.distance(corner, about));
  return length || 1;
}
