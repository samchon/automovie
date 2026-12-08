import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "./HUMAN_CHANNEL_ORDER";
import { motionHumanChannel } from "./motionHumanChannel";

/*
 * Joint primitives: clinical angles written on the joints of a channel
 * directly, for the parts no effector goal places (the head's nod, the shoulder
 * girdle's shrug, the spine's slump).
 */

/**
 * The channels a set of angles is written on.
 * Parameter angles: Angles by bone.
 * Returns: The channels of its bones, in
 * HUMAN_CHANNEL_ORDER.
 */
export function humanJointsChannels(
  angles: IAutoMovieMotionHumanJoints.Angles,
): AutoMovieMotionHumanChannel[] {
  const found: readonly AutoMovieMotionHumanChannel[] = (
    Object.keys(angles) as AutoMovieHumanoidBone[]
  ).map(
    (bone: AutoMovieHumanoidBone): AutoMovieMotionHumanChannel =>
      motionHumanChannel(bone),
  );
  return HUMAN_CHANNEL_ORDER.filter((c: AutoMovieMotionHumanChannel): boolean =>
    found.includes(c),
  );
}
