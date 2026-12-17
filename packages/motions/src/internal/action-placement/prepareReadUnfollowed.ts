import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import type { IClosedLimbWindow } from "./IClosedLimbWindow";
import type { IFollowDemand } from "./IFollowDemand";

/**
 * Read the plan without its live follower channels while seeding the other
 * limbs. A follow through the action's end also applies at the clamped end.
 */
export function prepareReadUnfollowed(
  track: IAutoMovieMotionHumanPreparedPosture,
  motionEnd: number,
): IAutoMovieMotionHumanPreparedPosture["read"] {
  const { follows, prepareRead, read }: IAutoMovieMotionHumanPreparedPosture =
    track;
  if (
    follows === undefined ||
    follows.length === 0 ||
    prepareRead === undefined
  )
    return read;
  const windows: readonly IAutoMovieMotionHumanFollow[] = follows.map(
    (
      { channel, start, end }: IAutoMovieMotionHumanFollow,
    ): IAutoMovieMotionHumanFollow => ({
      channel,
      start,
      end: end >= motionEnd ? Infinity : end,
    }),
  );
  const times: readonly number[] = windows
    .flatMap(({ start, end }: IClosedLimbWindow): number[] => [start, end])
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, index: number, all: readonly number[]): boolean =>
        time !== Infinity && (index === 0 || time !== all[index - 1]),
    );
  const demands: readonly IFollowDemand[] = times.map(
    (time: number): IFollowDemand => {
      const open: AutoMovieMotionHumanChannel[] = HUMAN_CHANNEL_ORDER.filter(
        (channel: AutoMovieMotionHumanChannel): boolean =>
          !windows.some(
            (follow: IAutoMovieMotionHumanFollow): boolean =>
              follow.channel === channel &&
              follow.start <= time &&
              time < follow.end,
          ),
      );
      return {
        time,
        read:
          open.length === HUMAN_CHANNEL_ORDER.length
            ? read
            : prepareRead.call(track, open),
      };
    },
  );
  const after: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      demands.length,
      (index: number): number => demands[index]!.time,
    );
  return (
    ...[t, projection, evaluation]: Parameters<typeof read>
  ): IAutoMovieMotionHumanPosture =>
    (demands[after(t) - 1]?.read ?? read)(t, projection, evaluation);
}
