import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitBand,
  IAutoMovieResult,
} from "@automovie/interface";

import { correspondenceConstructionPortCurveLengths } from "./correspondenceConstructionPortCurveLengths";
import { correspondenceConstructionPortCurvePhases } from "./correspondenceConstructionPortCurvePhases";

export function correspondenceConstructionPortCurve(
  child: IAutoMovieConstructionSplitBand.ISide,
  loop: readonly AutoMovieVector3Tuple[],
  kind: "angle" | "length",
): IAutoMovieResult<number[]> {
  return kind === "length"
    ? correspondenceConstructionPortCurveLengths(child, loop)
    : correspondenceConstructionPortCurvePhases(child, loop);
}
