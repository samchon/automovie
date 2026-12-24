import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Read a coordinate, or the sum of a share, at one second as seen from one side.
 *
 * A body without curves there keeps the values with which it began.
 */
export function readCoordinate(
  { bodies }: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, coordinates }: Pick<IAutoMovieResolvedCoordinateUse, "body" | "coordinates">,
  second: number,
  side: AutoMovieCompilerSide,
): { readonly value: number; readonly rate: number } {
  const covering: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one: IAutoMovieResolvedPieces): boolean => one.body === body && one.interval.start <= second && second <= one.interval.end,
  );
  const own: IAutoMovieResolvedPieces | undefined = side === "left"
    ? covering[0]
    : covering.at(-1);
  const { rig, start } = bodies[body]!;
  const value: Float64Array = new Float64Array(1);
  const rate: Float64Array = new Float64Array(1);
  let [sum, change]: [number, number] = [0, 0];
  for (const coordinate of coordinates) {
    const curve: IAutoMovieStagedCurve | null = own?.coordinates[coordinate] ??
      null;
    if (curve === null) {
      sum +=
        own?.still[coordinate] ?? start?.values[coordinate] ?? rig.coordinates[coordinate]!.rest;
      continue;
    }
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      value,
      rate,
    );
    sum += value[0]!;
    change += rate[0]!;
  }
  return { value: sum, rate: change };
}
