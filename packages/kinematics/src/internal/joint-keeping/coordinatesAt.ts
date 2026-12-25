import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/** The value of each coordinate of a body at a second of a motion, as seen from one side. */
export function coordinatesAt(
  { bodies, curves }: Pick<IAutoMovieStagedMotion, "bodies" | "curves">,
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): Float64Array {
  const { coordinates, still }: IAutoMovieStagedBody = bodies[body]!;
  const value: Float64Array = new Float64Array(1);
  return still.map((stands, coordinate) => {
    const curve: number = coordinates[coordinate]!;
    if (curve < 0) return stands;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curves[curve]!,
      second,
      side,
      value,
    );
    return value[0]!;
  });
}
