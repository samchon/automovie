import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** List all curves of a piece, those of its links that came off too. */
export function listPieceCurves(
  { place, attitude, coordinates, parted = [] }: IAutoMovieResolvedPieces,
): readonly IAutoMovieStagedCurve[] {
  return [
    place,
    attitude,
    ...coordinates,
    ...parted.flatMap((one) => [one.place, one.attitude]),
  ].filter((curve) => curve !== null);
}
