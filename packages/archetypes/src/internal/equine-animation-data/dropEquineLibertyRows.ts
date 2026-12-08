import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { radiusEquineBar } from "../equine-body-placement/radiusEquineBar";

/**
 * How far a bar part reaches below its end along a direction: a capsule's
 * radius, a cylinder's rim.
 */
export function dropEquineLibertyRows(
  part: IAutoMovieModelPart,
  direction: IAutoMovieVector3,
): number {
  return part.geometry.type === "primitive" &&
    part.geometry.shape.type === "cylinder"
    ? part.geometry.shape.radius * Math.hypot(direction.x, direction.z)
    : radiusEquineBar(part);
}
