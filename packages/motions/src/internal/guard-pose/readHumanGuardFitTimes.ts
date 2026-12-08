import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";

/** Collect the ordered instants at which active tracks affect the guard fit. */
export function readHumanGuardFitTimes(
  beneath: readonly Pick<IAutoMovieMotionHumanPreparedPart, "tracks">[],
  start: number,
  end: number,
): readonly number[] {
  const times: Set<number> = new Set([start]);
  for (const part of beneath)
    for (const track of part.tracks) {
      if (track.start >= end || track.end <= start) continue;
      if (track.type === "joint" && track.entered !== true) {
        const channel: ReturnType<typeof motionHumanChannel> =
          motionHumanChannel(track.bone);
        if (channel !== "head" && channel !== "trunk") continue;
        for (const time of track.angles.times)
          if (start < time && time < end) times.add(time);
      } else if (
        track.type !== "posture" ||
        (!track.channels.includes("head") && !track.channels.includes("trunk"))
      )
        continue;
      if (start < track.start && track.start < end) times.add(track.start);
      if (start < track.end && track.end < end) times.add(track.end);
      times.add(end);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}
