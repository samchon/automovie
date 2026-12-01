import {
  type IAutoMovieCreateDynamicActorExtendClip,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

import { actorWeightedArmPose } from "./actorWeightedArmPose";
import {
  createDynamicActorPoseClipMotionClip,
} from "./createDynamicActorPoseClipMotionClip";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

/*
 * Bake a moving arm goal with an easeInOut extension over the first half of a
 * positive second duration, then hold its sampled solved articulation. An
 * unresolved target sample returns null.
 */
export function createDynamicActorExtendClipMotionClip(
  props: IAutoMovieCreateDynamicActorExtendClip.IProps,
): IAutoMovieMotion | null {
  const extendedAt: number = props.duration * 0.5;
  return createDynamicActorPoseClipMotionClip({
    ...props,
    landmarks: [extendedAt],
    poseAt: (time: number): IAutoMoviePose | null => {
      const pose: IAutoMoviePose | null = props.poseAt(time);
      if (pose === null) return null;
      const weight: number =
        time >= extendedAt ? 1 : AutoMovieEngineMotionSampling.ease("easeInOut", time / extendedAt);
      return actorWeightedArmPose(props.skeleton, pose, weight);
    },
  });
}
