import type { IAutoMovieSampledChannel } from "@automovie/interface";

import type { IPreparedTrack } from "./IPreparedTrack";

/**
 * Sample a prepared track at a time as a copy of its channel and value.
 *
 * `segments` holds, by clock index, the segment each of the clip's shared
 * clocks found at `time` for this sample.
 */
export function sampleTrack(
  track: IPreparedTrack,
  time: number,
  segments: readonly number[],
): IAutoMovieSampledChannel {
  return {
    channel: { ...track.channel },
    value: track.read(time, track.clock < 0 ? 0 : segments[track.clock]!),
  };
}
