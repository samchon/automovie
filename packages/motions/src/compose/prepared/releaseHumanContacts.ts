import type {
  AutoMovieHumanLimb,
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
        tracks
          .filter(
            (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
              track.type === "limb"
                ? track.limb === limb
                : track.type === "posture" &&
                  track.over &&
                  track.driven.includes(limb),
          )
          .map(
            (
              track: IAutoMovieMotionHumanPreparedTrack,
            ): readonly [number, number] => [
              track.from / duration,
              track.to / duration,
            ],
          )
          .sort(
            (
              a: readonly [number, number],
              b: readonly [number, number],
            ): number => a[0] - b[0],
          ),
      );
    },
  );
}
