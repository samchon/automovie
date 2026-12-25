import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/** The value of a coordinate at a second as seen from one side, in its own unit. */
export function coordinateValue(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  coordinate: number,
  second: number,
  side: AutoMovieCompilerSide,
): number {
  const curve: number = body.coordinates[coordinate]!;
  if (curve < 0) return body.still[coordinate]!;
  const value: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    motion.curves[curve]!,
    second,
    side,
    value,
  );
  return value[0]!;
}
