import type {
  IAutoMovieChainBone,
  IAutoMoviePose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IRig as IHingedChainRig } from "../hinged-arm-fit/prepare-hinged-chain-source/IRig";
import { prepareHingedChainRig } from "../hinged-arm-fit/prepareHingedChainRig";
import { kinematicsPrepareHingedChainAt } from "../motion-kinematics/kinematicsPrepareHingedChainAt";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./prepare-chain-fit/IWorkspace";
import { prepareResolvePreparedChainFrames } from "./prepareResolvePreparedChainFrames";

/**
 * Complete a prepared chain with what every target of it shares: the placer of
 * its prescribed swivels and the effector frame readers of its fitted poses.
 * The placements of one workspace share its source and differ only in target
 * and prescription, so one placer serves them all, each placement the same to
 * the bit as one prepared alone; the placer reads no target of its source. The
 * readers use the chain's prepared frames, or the stage's source demand where
 * the chain has none.
 *
 * @param chain The prepared chain.
 * @param hinged The chain's hinged rig stage where a limb prepared it for the
 *   same chain, clinical tables and rest geometry; prepared here otherwise.
 * @returns The workspace.
 */
export function prepareChainFitReaders(
  chain: IPrepareChainFitWorkspace,
  hinged?: IHingedChainRig | null,
): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  return {
    chain,
    placer: kinematicsPrepareHingedChainAt(
      { ...chain.props, target: { x: 0, y: 0, z: 0 } },
      chain,
      hinged !== undefined || chain.prepared === null
        ? hinged
        : prepareHingedChainRig(
            chain.props,
            chain.prepared,
            chain.rig,
            chain.props.effectorRotation !== undefined,
            chain.stage.swivel ?? undefined,
          ),
    ),
    ...prepareFrames(chain),
  };
}

/**
 * The effector frame readers of a chain's fitted poses.
 */
function prepareFrames({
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
