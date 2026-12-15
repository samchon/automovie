import type {
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { kinematicsPrepareReadHingedChainSeed } from "../motion-kinematics/kinematicsPrepareReadHingedChainSeed";
import { lastChainJoints } from "./lastChainJoints";

/** Project the displayed bend onto the requested target's swivel axis. */
export function readFittedChainSeed(
  workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
  pose: IAutoMoviePose,
  target: IAutoMovieVector3,
): IAutoMovieSwivelSeed | null {
  const { chain } = workspace;
  if (chain.prepared === null || chain.articulation === null) return null;
  const { upper, lower } = lastChainJoints(pose, chain.props.chain);
  return kinematicsPrepareReadHingedChainSeed(chain.props, chain)(
    target,
    upper,
    lower,
  );
}
