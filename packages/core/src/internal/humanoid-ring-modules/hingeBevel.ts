import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISection } from "./ISection";

const add = AutoMovieGeometryVector3.add;
const scale = AutoMovieGeometryVector3.scale;

/**
 * Close a hinge on its 45-degree latitude.
 *
 * As in three.js r187 SphereGeometry (MIT), the unit latitude at
 * y = cos(π/4) has radius sin(π/4). Scale each axis by its own radius
 * so a wide torso retains its aspect ratio through the bevel.
 */
export function hingeBevel(
  hinge: IAutoMovieVector3,
  unitAxis: IAutoMovieVector3,
  radius: number,
  direction: -1 | 1,
  breadth: number = radius,
): ISection {
  const depth: number = radius * Math.SQRT1_2;
  return {
    centre: add(hinge, scale(unitAxis, direction * depth)),
    depth,
    breadth: breadth * Math.SQRT1_2,
  };
}
