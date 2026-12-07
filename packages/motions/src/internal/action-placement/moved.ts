import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { humanMotionChannels } from "../action-channels/humanMotionChannels";

/**
 * Whether a track besides a posture moves what its legs' fit reads.
 */
export function moved(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
): boolean {
  return humanMotionChannels({
    tracks: motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean => track !== posture,
    ),
  }).some(
    (channel: AutoMovieMotionHumanChannel): boolean =>
      channel === "root" ||
      channel === "trunk" ||
      channel === "leftLeg" ||
      channel === "rightLeg",
  );
}
