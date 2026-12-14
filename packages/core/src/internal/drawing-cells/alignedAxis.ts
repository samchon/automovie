import type { IAutoMovieVector3 } from "@automovie/interface";

import { BOX_AXES } from "./BOX_AXES";
import { PLANE_AXIS_EPSILON } from "./PLANE_AXIS_EPSILON";

/*
 * The one axis a normal faces, or `null` when it faces between axes.
 */
export function alignedAxis(normal: IAutoMovieVector3): "x" | "y" | "z" | null {
  const facing: ("x" | "y" | "z")[] = BOX_AXES.filter(
    (axis: "x" | "y" | "z"): boolean =>
      Math.abs(normal[axis]) > PLANE_AXIS_EPSILON,
  );
  return facing.length === 1 ? facing[0]! : null;
}
