import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { cutHumanContact } from "./cutHumanContact";
import { findHumanContactLimb } from "./findHumanContactLimb";

/*
 * A base's contact windows, each that pins a limb giving way over the seconds
 * a track closes that limb. A grip travels with its hand and a strike is the
 * movement's own, so those stay whole.
 */
export function releaseHumanContacts(
  windows: readonly IAutoMovieMotionHumanPreparedContact[],
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  duration: number,
): IAutoMovieMotionHumanPreparedContact[] {
  const closings: readonly IClosing[] = tracks
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IClosing[] => {
      const span: IClosing["span"] = {
        start: track.start / duration,
        end: track.end / duration,
      };
      return track.type === "limb"
        ? [{ channel: track.limb, span }]
        : track.type === "posture" && track.over
          ? track.driven.map(
              (channel: AutoMovieMotionHumanChannel): IClosing => ({
                channel,
                span,
              }),
            )
          : [];
    })
    .sort((a: IClosing, b: IClosing): number => a.span.start - b.span.start);
  return windows.flatMap(
    (
      window: IAutoMovieMotionHumanPreparedContact,
    ): IAutoMovieMotionHumanPreparedContact[] => {
      const limb: AutoMovieHumanLimb | undefined = findHumanContactLimb(
        window.part,
      );
      if (
        limb === undefined ||
        window.kind === "grip" ||
        window.kind === "strike"
      )
        return [window];
      return cutHumanContact(
        window,
        closings.flatMap(({ channel, span }: IClosing): IClosing["span"][] =>
          channel === limb ? [span] : [],
        ),
      );
    },
  );
}

/*
 * A limb closed by a track over a span of the motion.
 */
interface IClosing {
  /* The limb's channel. */
  channel: AutoMovieMotionHumanChannel;

  /* The span, ratios of the duration. */
  span: { start: number; end: number };
}
