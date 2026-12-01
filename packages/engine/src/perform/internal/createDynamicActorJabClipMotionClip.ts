import {
  type IAutoMovieCreateDynamicActorJabClip,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

import { actorWeightedArmPose } from "./actorWeightedArmPose";
import {
  createDynamicActorPoseClipMotionClip,
} from "./createDynamicActorPoseClipMotionClip";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

/*
 * Bake a moving strike goal with an easeIn envelope to the 40% peak and easeOut
 * retraction over the remaining positive second duration. An unresolved target
 * sample returns null.
 */
export function createDynamicActorJabClipMotionClip(
  props: IAutoMovieCreateDynamicActorJabClip.IProps,
): IAutoMovieMotion | null {
  const peakAt: number = props.duration * 0.4;
  return createDynamicActorPoseClipMotionClip({
    ...props,
    landmarks: [peakAt],
    poseAt: (time: number): IAutoMoviePose | null => {
      const pose: IAutoMoviePose | null = props.poseAt(time);
      if (pose === null) return null;
      const weight: number =
        time <= peakAt
          ? AutoMovieEngineMotionSampling.ease("easeIn", time / peakAt)
          : 1 - AutoMovieEngineMotionSampling.ease("easeOut", (time - peakAt) / (props.duration - peakAt));
      return actorWeightedArmPose(props.skeleton, pose, weight);
    },
  });
}
