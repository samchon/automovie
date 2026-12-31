import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the moment that the parts of the bodies ask for by turning against each other, in the world. */
export function readInnerRate(
  inner: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieVector3 {
  const rates: Float64Array = new Float64Array(3);
  if (inner)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(inner, second, side, new Float64Array(3), rates);
  return { x: rates[0]!, y: rates[1]!, z: rates[2]! };
}
