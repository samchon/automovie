import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

/**
 * Extend only terminal tracks and foot plants when a host clock outlasts a
 * measured gait. Preserve the authored endpoint tests in seconds and in
 * normalized contact time. A clamp remains on both posture reader paths.
 */
export function holdMotionGait(
  gait: IAutoMovieMotionHumanStep.IGaitPart,
  duration: number,
): IAutoMovieMotionHumanPreparedPart {
  if (!(gait.end < duration - 1e-6)) return gait;
  const scale: number = gait.end / duration;
  return {
    ...gait,
    tracks: gait.tracks.map((
      track: IAutoMovieMotionHumanPreparedTrack,
    ): IAutoMovieMotionHumanPreparedTrack => {
      if (track.end < gait.end - 1e-6) return track;
      if (track.type !== "posture") return { ...track, end: duration };
      const limit: number = gait.end;
      return {
        ...track, end: duration,
        read: (t: number): ReturnType<typeof track.read> => track.read(Math.min(t, limit)),
        ...(track.prepareRead === undefined ? {} : {
          prepareRead: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanActionPlan.Read => {
            const bound: IAutoMovieMotionHumanActionPlan.Read = track.prepareRead!(channels);
            return (t: number): ReturnType<typeof bound> => bound(Math.min(t, limit));
          },
        }),
      };
    }),
    contacts: gait.contacts.map((
      contact: IAutoMovieMotionHumanPreparedContact,
    ): IAutoMovieMotionHumanPreparedContact => ({
      ...contact, start: contact.start * scale,
      end: contact.end >= 1 - 1e-6 ? 1 : contact.end * scale,
    })),
  };
}
