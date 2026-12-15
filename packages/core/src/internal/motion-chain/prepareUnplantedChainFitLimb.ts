import type {
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { plantingPrepareChainPlant } from "../motion-planting/plantingPrepareChainPlant";
import { chainFitLimbRequest } from "./chainFitLimbRequest";
import { chainFitReference } from "./chainFitReference";
import type { ILimb } from "./prepare-chain-fit/ILimb";
import type { ILimbOptions } from "./prepare-chain-fit/ILimbOptions";
import { prepareChainFitAt } from "./prepareChainFitAt";
import { prepareChainFitReaders } from "./prepareChainFitReaders";
import { prepareChainFitStage } from "./prepareChainFitStage";

/**
 * Prepare the fits of a limb whose chain has no rig constants, because it is
 * not parent to child twice: each pose places it by forward kinematics and
 * prepares its own rig stage, as a one-shot fit does.
 *
 * @param source The limb, with merged clinical axes.
 * @param poseResolution The rig's immutable pose resolution, where held.
 * @returns The workspace of a source pose under goal options.
 */
export function prepareUnplantedChainFitLimb(
  source: ILimb,
  poseResolution: IAutoMovieSkeletonPoseResolution.IRig | undefined,
): (
  pose: IAutoMoviePose,
  options?: ILimbOptions,
) => AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace {
  const plant: (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null =
    plantingPrepareChainPlant(source, poseResolution);
  return (pose, options = {}) => {
    const { authored, ...goal }: ILimbOptions = options;
    const prepared: IAutoMoviePreparedChainPlant | null = plant(pose);
    return prepareChainFitReaders(
      prepareChainFitAt(
        prepareChainFitStage(source, poseResolution, prepared),
        chainFitLimbRequest(source, pose, goal),
        prepared,
        chainFitReference(goal.reference),
        authored === undefined ? undefined : () => authored,
      ),
    );
  };
}
