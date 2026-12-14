import type {
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/AutoMovieCoreMotionKinematics";
import { kinematicsPrepareReadHingedChainSeed } from "../motion-kinematics/kinematicsPrepareReadHingedChainSeed";
import { lastChainJoints } from "./lastChainJoints";

/** Invert the displayed bend with the same parent frame and clinical axes. */
export function readFittedChainSeed(
  workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
  pose: IAutoMoviePose,
): IAutoMovieSwivelSeed | null {
  const { chain } = workspace;
  if (chain.prepared === null || chain.articulation === null) return null;
  const { upper, lower } = lastChainJoints(pose, chain.props.chain);
  return kinematicsPrepareReadHingedChainSeed(chain.props, chain)(
    workspace.effector(pose).worldPosition,
    upper,
    lower,
  );
}
