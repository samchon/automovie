import type {
  IAutoMovieScheduleCue,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

/**
 * The cues of a track the laws declare.
 *
 * @param walk The walk.
 * @param of The track.
 * @returns Its cues, or undefined when the laws declare no such track.
 */
export function findScheduleTrack(
  walk: IAutoMovieScheduleWalk.IWalk,
  of: string,
): readonly IAutoMovieScheduleCue[] | undefined {
  const { cues } = walk.laws;
  return cues !== undefined && Object.hasOwn(cues, of) ? cues[of] : undefined;
}
