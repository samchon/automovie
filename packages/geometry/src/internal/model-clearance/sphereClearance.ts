import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, dot, subtract } from "../vectors/vector3";
import type { IClearanceSolid } from "./IClearanceSolid";

/**
 * The greatest travel along a unit direction at which two balls keep a gap, or `null` where one
 * passes the other.
 *
 * Their centres are then as far apart as both radii and the gap, which is the greater root of
 * a quadratic. It is read from the distance of the other centre from the line of travel, so a
 * graze is not lost in the difference of two squares.
 */
export function sphereClearance(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3, gap: number,
): number | null {
  const way: IAutoMovieVector3 = subtract(centreOf(fixed), centreOf(moving));
  const along: number = dot(way, direction);
  const beside: IAutoMovieVector3 = addScaled(way, direction, -along);
  const apart: number = moving.core.radius + fixed.core.radius + gap;
  const left: number = apart * apart - dot(beside, beside);
  return left < 0 ? null : along + Math.sqrt(left);
}

function centreOf({ core: { vertices } }: IClearanceSolid): IAutoMovieVector3 {
  return { x: vertices[0]!, y: vertices[1]!, z: vertices[2]! };
}
