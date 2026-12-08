import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "./motionHumanChannel";

/** The channels one prepared track drives. */
export function humanTrackChannels(
  track: IAutoMovieMotionHumanPreparedTrack,
): AutoMovieMotionHumanChannel[] {
  switch (track.type) {
    case "root":
      return ["root"];
    case "prop":
    case "goals":
      return [];
    case "limb":
      return [track.limb];
    case "posture":
      return [...track.driven];
    case "compression":
      return ["trunk"];
    case "joint":
      return track.driven === false ? [] : [motionHumanChannel(track.bone)];
    case "level":
      return [motionHumanChannel(track.bone)];
    case "aim":
      return track.chain.map(
        ({
          bone,
        }: IAutoMovieMotionHumanPreparedAim.ILink): AutoMovieMotionHumanChannel =>
          motionHumanChannel(bone),
      );
  }
}
