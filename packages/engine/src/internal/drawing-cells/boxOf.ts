import type { IAutoMovieDrawingScheduleBox, IAutoMovieVector3 } from "@automovie/interface";

import { axisValues } from "../drawing-projection/axisValues";
import { drawingRange } from "../drawing-projection/drawingRange";
import { roundDrawingVector } from "../drawing-rounding/roundDrawingVector";

/*
 * The rounded bounds of a non-empty point list, folded per axis.
 */
export function boxOf(
  points: readonly IAutoMovieVector3[],
): IAutoMovieDrawingScheduleBox {
  const x: { min: number; max: number } = drawingRange(
    axisValues(points, "x"),
  );
  const y: { min: number; max: number } = drawingRange(
    axisValues(points, "y"),
  );
  const z: { min: number; max: number } = drawingRange(
    axisValues(points, "z"),
  );
  return {
    min: roundDrawingVector({
      x: x.min,
      y: y.min,
      z: z.min,
    }),
    max: roundDrawingVector({
      x: x.max,
      y: y.max,
      z: z.max,
    }),
  };
}
