import type {
  IAutoMovieDrawingScheduleBox,
  IAutoMovieHalfSpacePlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BOX_AXES } from "./BOX_AXES";
import { alignedAxis } from "./alignedAxis";

/*
 * The box a cell's half-spaces close, when they are axis-aligned and closed.
 */
export function axisAlignedCellBox(
  planes: readonly IAutoMovieHalfSpacePlane[],
): IAutoMovieDrawingScheduleBox | null {
  const min: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const max: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  for (const plane of planes) {
    const axis: "x" | "y" | "z" | null = alignedAxis(plane.normal);
    if (axis === null) return null;
    const scale: number = plane.normal[axis];
    const value: number = plane.offset / scale;
    if (scale > 0) max[axis] = Math.min(max[axis], value);
    else min[axis] = Math.max(min[axis], value);
  }
  // An axis no plane bounds keeps its unbounded maximum.
  return BOX_AXES.every(
    (axis: "x" | "y" | "z"): boolean => max[axis] !== Infinity,
  )
    ? { min, max }
    : null;
}
