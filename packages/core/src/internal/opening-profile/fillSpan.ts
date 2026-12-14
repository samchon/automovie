import type {
  IAutoMovieDrawingRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axisValues } from "../drawing-projection/axisValues";
import { drawingRange } from "../drawing-projection/drawingRange";

/*
 * Extent of the corners along one world axis.
 */
export function fillSpan(
  corners: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): number {
  const range: IAutoMovieDrawingRange.IResult = drawingRange(
    axisValues(corners, axis),
  );
  return range.max - range.min;
}
