import type {
  IAutoMovieChainBone,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";
import { prepareResolvePreparedChainFrames } from "../prepareResolvePreparedChainFrames";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./IWorkspace";

/**
 * The effector frame readers of a chain's fitted poses.
 */
export function prepareChainFitFrames({
  props,
  prepared,
  rig,
  stage,
}: IPrepareChainFitWorkspace): Pick<
  AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  "effector" | "rotation"
> {
  if (prepared !== null) {
    const { frames, rotation } = prepareResolvePreparedChainFrames({
      prepared,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      rig,
    });
    return {
      effector: (pose: IAutoMoviePose): IAutoMovieChainBone =>
        frames(pose.joints).effector,
      rotation: (pose: IAutoMoviePose): IAutoMovieQuaternion =>
        rotation(pose.joints),
    };
  }
  const index: number = AutoMovieEngineBoneIndex[props.chain.effector];
  const effector = (pose: IAutoMoviePose): IAutoMovieChainBone =>
    stage.readSource(pose)[index]!;
  return {
    effector,
    rotation: (pose: IAutoMoviePose): IAutoMovieQuaternion =>
      effector(pose).worldRotation,
  };
}
