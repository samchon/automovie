import type { IAutoMovieVector3 } from "@automovie/interface";

import { overflowsBinary64Math } from "./overflowsBinary64Math";
import { pointSegmentParameter } from "./pointSegmentParameter";

/*
 * Distance in metres from a point to a closed segment in one coordinate frame.
 * Coincident endpoints give point distance without collapsing tiny nonzero
 * spans. Godot's Geometry3D::get_closest_point_to_segment uses the same
 * bounded projection. The segment solver's scaling, strict tie and world
 * witness rounding remain in effect for the pair's sphere test.
 */
export function pointSegmentDistanceMath(
  point: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const along: number = pointSegmentParameter(point, a, b);
  const distance: number = Math.hypot(
    a.x + (b.x - a.x) * along - point.x,
    a.y + (b.y - a.y) * along - point.y,
    a.z + (b.z - a.z) * along - point.z,
  );
  if (overflowsBinary64Math(distance))
    throw new Error("Segment proximity cannot represent its witness distance.");
  return distance;
}
