import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { readTrack } from "./readTrack";

/**
 * Prepare a movement to be read by coordinate. Several additions change or trail the same one, and
 * its curve is written once for all of them.
 */
export function prepareTracks(
  pieces: readonly IAutoMovieResolvedPieces[],
): (body: number, coordinate: number) => IAutoMovieStagedCurve | null {
  const known: Map<string, IAutoMovieStagedCurve | null> = new Map();
  return (body, coordinate) => {
    const key: string = `${body} ${coordinate}`;
    const before: IAutoMovieStagedCurve | null | undefined = known.get(key);
    if (before !== undefined) return before;
    const track: IAutoMovieStagedCurve | null = readTrack(pieces, body, coordinate);
    known.set(key, track);
    return track;
  };
}
