import type {
  IAutoMovieOpeningFillExtent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { fillSpan } from "./fillSpan";

export function openingFillExtent(
  corners: readonly IAutoMovieVector3[],
): IAutoMovieOpeningFillExtent.IResult {
  const spanX: number = fillSpan(corners, "x");
  const spanY: number = fillSpan(corners, "y");
  const spanZ: number = fillSpan(corners, "z");
  return {
    width: roundDrawingScalar(Math.max(spanX, spanZ)),
    height: roundDrawingScalar(spanY),
  };
}
