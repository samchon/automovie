import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";

/** Channels whose joints place the frame of a bone. */
export function boneDependencies(
  body: IAutoMovieMotionHumanBody,
  tip: AutoMovieHumanoidBone,
): readonly AutoMovieMotionHumanChannel[] {
  const channels: AutoMovieMotionHumanChannel[] = [];
  for (
    let bone: AutoMovieHumanoidBone | null = tip;
    bone !== null;
    bone = body.bones[AutoMovieEngineBoneIndex[bone]]!.parent
  ) {
    const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
    if (!channels.includes(channel)) channels.push(channel);
  }
  return channels;
}
