import type {
  IAutoMovieMotionInterval,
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
) {
  const byBody = new Map<number, IAutoMovieResolvedPieces[]>();
  const life = new Map<number, IAutoMovieMotionInterval>();
  const motion = new Map<number, IAutoMovieMotionInterval>();
  for (const piece of pieces) {
    const { body, interval } = piece;
    const include = (times: Map<number, IAutoMovieMotionInterval>): void => {
      const prior = times.get(body);
      times.set(
        body,
        prior === undefined
          ? interval
          : {
              start: Math.min(interval.start, prior.start),
              end: Math.max(interval.end, prior.end),
            },
      );
    };
    include(life);
    if (interval.start >= interval.end) continue;
    include(motion);
    let list = byBody.get(body);
    if (list === undefined) byBody.set(body, list = []);
    list.push(piece);
  }
  for (const list of byBody.values())
    list.sort((a, b) => a.interval.start - b.interval.start);
  const known: Map<string, IAutoMovieStagedCurve | null> = new Map();
  const trackOf = (
    body: number,
    coordinate: number,
  ): IAutoMovieStagedCurve | null => {
    const key: string = `${body} ${coordinate}`;
    const before: IAutoMovieStagedCurve | null | undefined = known.get(key);
    if (before !== undefined) return before;
    const track = readTrack(byBody.get(body) ?? [], coordinate);
    known.set(key, track);
    return track;
  };
  return { trackOf, life, motion };
}
