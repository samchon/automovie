import { AutoMovieGeometryBoneIndex } from "../../kinematics/skeleton/AutoMovieGeometryBoneIndex";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsChains } from "../../motion/chain/AutoMovieGeometryKinematicsChains";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { lastChainJoints } from "./lastChainJoints";
import type { IArticulation } from "./prepare-chain-fit/IArticulation";
import type { IReference } from "./prepare-chain-fit/IReference";
import type { IStage } from "./prepare-chain-fit/IStage";
import type { IWorkspace } from "./prepare-chain-fit/IWorkspace";
import { prepareChainFitRig } from "./prepareChainFitRig";
import { prepareOrientChainEffector } from "./prepareOrientChainEffector";

/**
 * Prepare one source pose's chain fit on a prepared rig stage: the stage
 * holds everything the rig fixes, and this reads only the source pose, the
 * chain it places, the reference and the goal options.
 *
 * The source effector is read lazily, at the fit's admission site, from the
 * caller's authored reader where given and the stage's source demand
 * otherwise. A supplied fixed workspace belongs to the same source pose and
 * stage under other goal options; its pose readings are borrowed.
 *
 * @param stage The rig stage (`prepareChainFitStage`).
 * @param props The source request, with merged clinical axes.
 * @param prepared The chain placed under the source pose; null for none.
 * @param reference The articulation the fit stays near.
 * @param readAuthored The source pose's frames, where the caller holds them.
 * @param fixed The same source's workspace under other goal options.
 * @returns The workspace.
 */
export function prepareChainFitAt(
  stage: IStage,
  props: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant | null,
  reference: IReference,
  readAuthored?: AutoMovieGeometryMotionKinematics.ISeededChainReadAuthored,
  fixed?: IWorkspace,
): IWorkspace {
  const rig: AutoMovieGeometryMotionKinematics.IHingedChainFitRig =
    prepareChainFitRig(props, prepared, stage, reference, fixed?.rig);
  const authoredJoints: IArticulation =
    fixed?.authoredJoints ?? lastChainJoints(props.pose, props.chain);
  const referenceJoints: IArticulation = reference.joints ?? authoredJoints;
  const retainedJoints: readonly IAutoMovieJointPose[] =
    fixed?.retainedJoints ??
    props.pose.joints.filter(
      (joint: IAutoMovieJointPose): boolean =>
        joint.bone !== props.chain.upper && joint.bone !== props.chain.lower,
    );
  const effectorIndex: number = AutoMovieGeometryBoneIndex[props.chain.effector];
  const lowerIndex: number = AutoMovieGeometryBoneIndex[props.chain.lower];

  /**
   * The effector of the source pose, admitting every joint of it.
   */
  const authored: () => IAutoMovieVector3 =
    fixed?.authored ??
    ((): IAutoMovieVector3 =>
      (readAuthored === undefined
        ? stage.readSource(props.pose)
        : readAuthored())[effectorIndex]!.worldPosition);

  /**
   * The source's pose with the chain's two articulations replaced.
   */
  function pose(
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMoviePose {
    return { ...props.pose, joints: [...retainedJoints, upper, lower] };
  }

  const orient: ReturnType<typeof prepareOrientChainEffector> =
    prepareOrientChainEffector(props, prepared ?? undefined, rig);

  return {
    props,
    prepared,
    stage,
    rig,
    authoredJoints,
    referenceJoints,
    retainedJoints,
    admitSource:
      fixed?.admitSource ??
      ((): IAutoMovieVector3 | undefined =>
        readAuthored === undefined && stage.admits?.(props.pose)
          ? undefined
          : authored()),
    articulation:
      fixed !== undefined
        ? fixed.articulation
        : prepared === null
          ? null
          : AutoMovieGeometryKinematicsChains.prepareTwoBoneChainArticulation({
              upper: prepared.upper,
              lower: prepared.lower,
              end: prepared.end,
            }),
    pose,
    clampUpper: rig.clamp(props.chain.upper),
    clampLower: rig.clamp(props.chain.lower),
    orient,
    authored,
    referenceLower: (): IAutoMovieResolvedBone =>
      stage.readReference(pose(referenceJoints.upper, referenceJoints.lower))[
        lowerIndex
      ]!,
  };
}
