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
  byBody?: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): { readonly value: number; readonly rate: number } {
  const list: readonly IAutoMovieResolvedPieces[] = byBody !== undefined
    ? (byBody.get(body) ?? [])
    : pieces;
  let own: IAutoMovieResolvedPieces | undefined;
  if (side === "left") {
    for (let i: number = 0; i < list.length; ++i) {
      const one: IAutoMovieResolvedPieces = list[i]!;
      if (
        (byBody !== undefined || one.body === body) &&
        one.interval.start <= second &&
        second <= one.interval.end
      ) {
        own = one;
        break;
      }
    }
  } else {
    for (let i: number = list.length - 1; i >= 0; --i) {
      const one: IAutoMovieResolvedPieces = list[i]!;
      if (
        (byBody !== undefined || one.body === body) &&
        one.interval.start <= second &&
        second <= one.interval.end
      ) {
        own = one;
        break;
      }
    }
  }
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
