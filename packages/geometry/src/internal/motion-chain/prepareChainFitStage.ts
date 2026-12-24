import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePreparedChainPlant,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import { prepareAdmitPreparedSkeletonPoseSource } from "../kinematics/forward-kinematics/prepareAdmitPreparedSkeletonPoseSource";
import { prepareHingedCandidateModel } from "../motion-kinematics/prepareHingedCandidateModel";
import { plantingPrepareChainRigConstants } from "../motion-planting/plantingPrepareChainRigConstants";
import type { IStage } from "./prepare-chain-fit/IStage";
import { prepareChainBoneDemand } from "./prepareChainBoneDemand";

/**
 * Prepare what a chain fit reads of its rig and rest geometry alone: the
 * rig-only readers, the swivel geometry before a root frame, the source and
 * reference frame demands and the source admission.
 *
 * The geometry is the chain's rig constants for a limb prepared once, or the
 * articulation-free frames one source pose places for a one-shot fit; either
 * way nothing here reads a pose, a goal or a target. The demands compute only
 * the requested bones and their ancestors on both prepared and raw rigs.
 *
 * @param props The rig, the chain and its merged clinical tables.
 * @param poseResolution The rig's immutable pose resolution, where held.
 * @param geometry The chain's rest geometry and domains; null for a chain that
 *   could not be prepared.
 * @returns The stage.
 */
export function prepareChainFitStage(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "chain" | "topology" | "jointAxes" | "restFrames"
  >,
  poseResolution: IAutoMovieSkeletonPoseResolution.IRig | undefined,
  geometry:
    | (IAutoMoviePrepareChainRigConstants.IFixed &
        Pick<IAutoMoviePreparedChainPlant, "rig">)
    | null,
): IStage {
  const constants: IAutoMoviePrepareChainRigConstants.IRig =
    geometry?.rig ??
    plantingPrepareChainRigConstants(props, geometry);
  return {
    constants,
    candidate: geometry?.lowerDomain.constraint?.abduction === null
      ? prepareHingedCandidateModel(props, geometry, constants)
      : undefined,
    swivel:
      geometry === null || geometry.lowerDomain.constraint?.abduction !== null
        ? null
        : AutoMovieGeometryHingedArmSwivel.prepare({
            midOffset: geometry.lowerOffset,
            midRest: geometry.lowerRotation,
            endOffset: geometry.effectorOffset,
            hinge: (
              props.jointAxes?.[props.chain.lower] ??
              AutoMovieGeometryDefaultJointAxes
            ).flexion,
          }),
    readSource: prepareChainBoneDemand(props, poseResolution, [
      props.chain.effector,
    ]),
    readReference: prepareChainBoneDemand(props, poseResolution, [
      props.chain.lower,
    ]),
    admits:
      poseResolution === undefined
        ? undefined
        : prepareAdmitPreparedSkeletonPoseSource(
            poseResolution,
          ),
  };
}
