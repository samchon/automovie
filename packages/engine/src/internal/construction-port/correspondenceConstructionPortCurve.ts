import type {
  IAutoMovieResult,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitBand,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { correspondenceConstructionPortCurveLengths } from "./correspondenceConstructionPortCurveLengths";
import { correspondenceConstructionPortCurvePhases } from "./correspondenceConstructionPortCurvePhases";

export function correspondenceConstructionPortCurve(
  child: IAutoMovieConstructionSplitBand.ISide,
  loop: readonly AutoMovieVector3Tuple[],
  kind: "angle" | "length",
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  return kind === "length"
    ? correspondenceConstructionPortCurveLengths(child, loop)
    : correspondenceConstructionPortCurvePhases(child, loop);
}
