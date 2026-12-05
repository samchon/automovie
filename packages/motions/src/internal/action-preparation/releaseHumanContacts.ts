import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import { cutHumanContact } from "./cutHumanContact";
import { findHumanContactLimb } from "./findHumanContactLimb";

/**
 * A base's contact windows, each that pins a limb giving way over the seconds
 * a track closes that limb. A grip travels with its hand and a strike is the
 * movement's own, so those stay whole.
 */
export function releaseHumanContacts(
  windows: readonly IAutoMovieMotionHumanPreparedContact[],
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  motionEnd: number,
): IAutoMovieMotionHumanPreparedContact[] {
  let spansByLimb: ReturnType<typeof groupClosingSpans> | undefined;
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
      spansByLimb ??= groupClosingSpans(tracks, motionEnd);
      const spans: readonly IClosing["span"][] | undefined =
        spansByLimb.get(limb);
      return spans === undefined ? [window] : cutHumanContact(window, spans);
    },
  );
}

function groupClosingSpans(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  motionEnd: number,
): Map<AutoMovieHumanLimb, IClosing["span"][]> {
  const closings: readonly IClosing[] = tracks
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IClosing[] => {
      const span: IClosing["span"] = {
        start: track.start / motionEnd,
        end: track.end / motionEnd,
      };
      return track.type === "limb"
        ? [{ channel: track.limb, span }]
        : track.type === "posture" && track.over
          ? HUMAN_POSTURE_LIMBS.flatMap(
              (channel: AutoMovieHumanLimb): IClosing[] =>
                track.driven.includes(channel) ? [{ channel, span }] : [],
            )
          : [];
    })
    .sort((a: IClosing, b: IClosing): number => a.span.start - b.span.start);
  const spansByLimb: Map<AutoMovieHumanLimb, IClosing["span"][]> = new Map();
  for (const { channel, span } of closings) {
    const spans: IClosing["span"][] | undefined = spansByLimb.get(channel);
    if (spans === undefined) spansByLimb.set(channel, [span]);
    else spans.push(span);
  }
  return spansByLimb;
}

/**
 * A limb closed by a track over a span of the motion.
 */
interface IClosing {
  /** The limb's channel. */
  channel: AutoMovieHumanLimb;

  /** The span, ratios of the motion's end. */
  span: { start: number; end: number };
}
