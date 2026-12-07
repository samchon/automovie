import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

/**
 * A motion that takes its stops itself, told of its contacts; none for any
 * other motion.
 */
export function haltHumanMotion(
  motion: IAutoMovieMotionHumanPrepared,
  contacts: readonly IAutoMovieMotionWeaponContact[],
): IAutoMovieMotionHumanPrepared | undefined {
  return motion.tracks.some(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "posture" && track.stop !== undefined,
  )
    ? {
        ...motion,
        tracks: motion.tracks.map(
          (
            track: IAutoMovieMotionHumanPreparedTrack,
          ): IAutoMovieMotionHumanPreparedTrack => {
            if (track.type !== "posture" || track.stop === undefined)
              return track;
            const { prepareRead: _prepareRead, ...base } = track;
            return { ...base, ...track.stop(contacts) };
          },
        ),
      }
    : undefined;
}
