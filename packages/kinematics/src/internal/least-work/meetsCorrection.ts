import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/**
 * Tell whether two corrections change one number of a body at one time.
 *
 * Two that move unlike joints share none, so one fold takes both and their order changes nothing.
 */
export function meetsCorrection(
  a: IAutoMovieResolvedPieces,
  b: IAutoMovieResolvedPieces,
): boolean {
  if (
    a.body !== b.body ||
    a.interval.start >= b.interval.end ||
    b.interval.start >= a.interval.end
  )
    return false;
  if (movesRoot(a) && movesRoot(b)) return true;
  return a.coordinates.some(
    (_, coordinate) => moves(a, coordinate) && moves(b, coordinate),
  );
}

function movesRoot({ place, attitude }: IAutoMovieResolvedPieces): boolean {
  return place !== null || attitude !== null;
}

function moves(
  { coordinates, still }: IAutoMovieResolvedPieces,
  coordinate: number,
): boolean {
  return coordinates[coordinate] !== null || still[coordinate] !== 0;
}
