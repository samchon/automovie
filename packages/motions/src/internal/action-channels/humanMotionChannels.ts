import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanTrackChannels } from "./humanTrackChannels";

/**
 * The channels a prepared motion's tracks drive, each once, in track order.
 */
export function humanMotionChannels(
  motion: Pick<IAutoMovieMotionHumanPreparedPart, "tracks">,
): AutoMovieMotionHumanChannel[] {
  const channels: readonly AutoMovieMotionHumanChannel[] =
    motion.tracks.flatMap(humanTrackChannels);
  return channels.filter(
    (channel: AutoMovieMotionHumanChannel, i: number): boolean =>
      channels.indexOf(channel) === i,
  );
}
