import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanChannelCovers } from "../../internal/action-channels/humanChannelCovers";

/*
 * Angles added to the joints a posture holds.
 * Parameter props: The channels, the window and the angles.
 * Returns: The primitive.
 * At a second when an angle is given for a bone outside the
 * channels.
 */
export function humanJointsAdd(
  props: IAutoMovieMotionHumanJoints.IAdd,
): IAutoMovieMotionHumanPrimitive {
  const channels: IAutoMovieMotionHumanJoints.IAdd["channels"] =
    props.channels;
  return {
    channels,
    reads: channels,
    start: props.start,
    end: props.end,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      for (const [bone, more] of Object.entries(props.delta(t)) as [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ][]) {
        if (!humanChannelCovers(props.channels, bone))
          throw new Error(
            `A joint primitive writes ${bone} outside its channels`,
          );
        const was: readonly [number, number, number] = joints[bone] ?? [
          0, 0, 0,
        ];
        joints[bone] = [was[0] + more[0], was[1] + more[1], was[2] + more[2]];
      }
      return { ...posture, joints };
    },
  };
}
