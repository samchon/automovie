import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryChainPlant } from "../../motion/chain/AutoMovieGeometryChainPlant";

import { lastChainJoints } from "./lastChainJoints";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./prepare-chain-fit/IWorkspace";
import { prepareChainFitAt } from "./prepareChainFitAt";
import { prepareChainFitStage } from "./prepareChainFitStage";

const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;

/**
 * Prepare the unchanged dependencies of several target fits for one chain. The
 * caller owns the lifetime and keeps the rig, source/reference poses, topology,
 * clinical tables and callbacks unchanged until the fits finish. An optional
 * authored reader must include this chain's effector FK from the exact source
 * pose and rig/mappings; callers may include other frames they need. Every
 * source joint must still receive ordered admission. The reader is invoked only
 * at the original lazy authored-FK site. A supplied poseResolution must be the
 * immutable snapshot of this exact rig, topology and clinical tables. It
 * computes only the chain's demanded frames; the raw rig admits every joint
 * in the same order before composing those ancestors. A supplied fixed workspace was prepared from the same six
 * source fields; its rig stage, placed chain and source readings are shared,
 * and the new workspace owns only its reference, continuity and goal policy. A
 * plant that places the chain from its rig constants (`placeChainPlant`) hands
 * over the constants' rig-only readers with it, which the caller built for
 * these same clinical tables; any other chain gets readers of its own.
 *
 * The rig stage (`prepareChainFitStage`) is prepared for this source pose.
 */
export function prepareChainFit(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  readAuthored?: AutoMovieGeometryMotionKinematics.ISeededChainReadAuthored,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
  fixed?: IPrepareChainFitWorkspace,
  plant?: () => IAutoMoviePreparedChainPlant | null,
): IPrepareChainFitWorkspace {
  const props: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
    ...source,
    jointAxes:
      fixed?.props.jointAxes ??
      poseResolution?.jointAxes ??
      skeletonJointAxes(
        source.skeleton,
        source.jointAxes,
      ),
  };
  // A caller that holds the rig's chain constants and the pose's frame of
  // the chain root's parent places the chain itself (`placeChainPlant`);
  // otherwise the articulation-free pose is read by forward kinematics.
  const prepared: IAutoMoviePreparedChainPlant | null =
    fixed === undefined
      ? (plant?.() ??
        AutoMovieGeometryChainPlant.prepareChainPlant(
          props,
          poseResolution,
        )(props.pose))
      : fixed.prepared;
  const referencePose: IAutoMoviePose | undefined = props.referencePose;
  // The rig reads a reference pose's first record of each chain bone.
  const firstRecord = (
    bone: IAutoMovieJointPose["bone"],
  ): IAutoMovieJointPose | undefined =>
    referencePose?.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    );
  return prepareChainFitAt(
    fixed?.stage ?? prepareChainFitStage(props, poseResolution, prepared),
    props,
    prepared,
    {
      upper: firstRecord(props.chain.upper),
      lower: firstRecord(props.chain.lower),
      weight: props.referenceWeight ?? 1,
      joints:
        referencePose === undefined || referencePose === props.pose
          ? undefined
          : lastChainJoints(referencePose, props.chain),
    },
    readAuthored,
    fixed,
  );
}
