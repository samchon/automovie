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
  const values = still.slice();
  for (let coordinate = 0; coordinate < values.length; ++coordinate) {
    const curve = coordinates[coordinate]!;
    if (curve >= 0)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curves[curve]!, second, side, values, null, coordinate);
  }
  return values;
}
