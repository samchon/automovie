import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";
import type { IRig as IHingedChainRig } from "../hinged-arm-fit/prepare-hinged-chain-source/IRig";
import { prepareHingedChainRig } from "../hinged-arm-fit/prepareHingedChainRig";
import { plantingPrepareChainConstants } from "../motion-planting/plantingPrepareChainConstants";
import { plantingPreparePlaceChainPlant } from "../motion-planting/plantingPreparePlaceChainPlant";
import { identity } from "../rotation/quaternion/identity";
import type { ILimb } from "./prepare-chain-fit/ILimb";
import type { ILimbOptions } from "./prepare-chain-fit/ILimbOptions";
import type { IStage } from "./prepare-chain-fit/IStage";
import { chainFitLimbRequest } from "./chainFitLimbRequest";
import { chainFitReference } from "./chainFitReference";
import { prepareChainBoneDemand } from "./prepareChainBoneDemand";
import { prepareChainFitAt } from "./prepareChainFitAt";
import { prepareChainFitReaders } from "./prepareChainFitReaders";
import { prepareChainFitStage } from "./prepareChainFitStage";
import { prepareUnplantedChainFitLimb } from "./prepareUnplantedChainFitLimb";

/**
 * Prepare a limb's chain fits once, for any source pose and goal options.
 *
 * The rig fixes the merged clinical axes, the chain's rig constants
 * (`prepareChainConstants`), the fit's rig-only readers, the swivel geometry,
 * the hinged placer's bases, range and decompositions, and the frame demands
 * of the source and the reference; all of them are prepared here. Each call
 * then reads only its pose: it places the chain from the frame of the chain
 * root's parent (`preparePlaceChainPlant`), from the caller's resolved frames
 * where given and the parent demand otherwise, and builds the workspace's
 * pose-dependent members, as pinocchio (b4a2283,
 * `include/pinocchio/src/algorithm/kinematics.hxx`,
 * `forwardKinematics(model, data, q)`) builds its model once and writes only
 * its data per query.
 *
 * A call's workspace equals `prepareSeededChainFit` of the same request with
 * the same pose resolution and a plant placed from the same constants, to the
 * bit; so does its placer, against `prepareHingedChainAt` on that workspace. A
 * chain that is not parent to child twice has no rig constants and prepares
 * its rig stage from each pose's forward kinematics instead.
 *
 * @param limb The rig, the chain and its clinical tables, unchanged while the
 *   result is in use.
 * @param poseResolution The rig's immutable pose resolution, where the caller
 *   holds one for the same rig and clinical tables.
 * @returns The workspace of a source pose under goal options.
 */
export function prepareSeededChainFitLimb(
  limb: ILimb,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): (
  pose: IAutoMoviePose,
  options?: ILimbOptions,
) => AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  const source: ILimb = {
    ...limb,
    jointAxes:
      poseResolution?.jointAxes ??
      AutoMovieEngineKinematics.skeletonJointAxes(
        limb.skeleton,
        limb.jointAxes,
      ),
  };
  const constants: AutoMovieEngineMotionPlanting.IChainConstants | null =
    plantingPrepareChainConstants(source);
  if (constants === null) return prepareUnplantedChainFitLimb(source, poseResolution);
  const stage: IStage = prepareChainFitStage(source, poseResolution, constants);
  const hinged: IHingedChainRig | null = prepareHingedChainRig(
    source,
    constants,
    constants.rig,
    true,
    stage.swivel ?? undefined,
  );
  const place: (
    parent: AutoMovieEngineMotionPlanting.IPlaceChainPlantParent,
  ) => IAutoMoviePreparedChainPlant =
    plantingPreparePlaceChainPlant(constants);
  const parent: number =
    constants.parent === null ? -1 : AutoMovieEngineBoneIndex[constants.parent];
  const readParent: ((pose: IAutoMoviePose) => IAutoMovieResolvedBones) | null =
    constants.parent === null
      ? null
      : prepareChainBoneDemand(source, poseResolution, [constants.parent]);
  return (pose, options = {}) => {
    const { authored, ...goal }: ILimbOptions = options;
    const props: Omit<IAutoMovieFitChainToTargetProps, "target"> =
      chainFitLimbRequest(source, pose, goal);
    let prepared: IAutoMoviePreparedChainPlant | null;
    if (readParent === null)
      prepared = place({
        worldPosition: pose.root?.translation ?? { x: 0, y: 0, z: 0 },
        worldRotation:
          pose.root?.rotation ?? identity(),
      });
    else {
      const frame: IAutoMovieResolvedBone | undefined = (authored ??
        readParent(pose))[parent];
      prepared = frame === undefined ? null : place(frame);
    }
    return prepareChainFitReaders(
      prepareChainFitAt(
        stage,
        props,
        prepared,
        chainFitReference(goal.reference),
        authored === undefined ? undefined : () => authored,
      ),
      prepared === null ? undefined : hinged,
    );
  };
}

