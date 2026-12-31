import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read a curve of three components at a second as seen from one side. */
export function readVectorCurve(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieVector3 {
  const values: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values);
  return { x: values[0]!, y: values[1]!, z: values[2]! };
}
