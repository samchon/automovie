import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsChains } from "../../kinematics/AutoMovieEngineKinematicsChains";
import { AutoMovieEngineSkeletonPose } from "../../kinematics/AutoMovieEngineSkeletonPose";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";
import { prepareBoneMap } from "../../internal/motion-retargeting/prepareBoneMap";
import { prepareChainFitRig } from "../../internal/motion-chain/prepareChainFitRig";
import { prepareOrientChainEffector } from "./prepareOrientChainEffector";

/*
 * Prepare the unchanged dependencies of several target fits for one chain. The
 * caller owns the lifetime and keeps the rig, source/reference poses, topology,
 * clinical tables and callbacks unchanged until the fits finish. An optional
 * authored reader must include this chain's effector FK from the exact source
 * pose and rig/mappings; callers may include other frames they need. Every
 * source joint must still receive ordered admission. The reader is invoked only
 * at the original lazy authored-FK site. A supplied resolution reader is owned
 * by this same synchronous operation, allowing source, zeroed and reference FK
 * to share exact completed math. A supplied poseResolution must be the
 * immutable snapshot of this exact rig, topology and clinical tables. It
 * computes only the chain's demanded frames; omission retains the raw full-FK
 * admission path. The internal fixed workspace is produced only by
 * prepareChainFitSource from the same immutable six source fields and no goal fields.
 * It shares source geometry, axes, authored readings, articulation and non-bend
 * pose prefix; each new workspace still owns its reference, continuity and goal
 * policy. Explicit curve continuation can request complete source admission
 * without demanding authored effector FK. The supplied immutable rig resolves
 * an empty output demand but still admits every current joint/root in order.
 * The rig factory proves its original own data-method; foreign, copied, proxied
 * or replaced readers retain the full authored path. Completion belongs only to
 * this unchanged source, and failure publishes no completion state. A plant
 * that places the chain from its rig constants (`placeChainPlant`) hands over
 * the constants' rig-only readers with it, which the caller built for these
 * same clinical tables; any other chain gets readers of its own.
 */
export function prepareChainFit(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  readAuthored?: AutoMovieEngineMotionKinematics.ISeededChainReadAuthored,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
  fixed?: prepareChainFit.IWorkspace,
  plant?: () => IAutoMoviePreparedChainPlant | null,
): prepareChainFit.IWorkspace {
  const props: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
    ...source,
    jointAxes:
      fixed?.props.jointAxes ??
      poseResolution?.jointAxes ??
      AutoMovieEngineKinematics.skeletonJointAxes(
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
        AutoMovieEngineMotionPlanting.prepareChainPlant(
          props,
          poseResolution,
        )(props.pose))
      : fixed.prepared;
  const rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig =
    prepareChainFitRig(props, prepared, fixed?.rig);
  // The joints the source pose fixes: the chain's articulation, the reference's
  // and every other record in its order.
  const referencePose: IAutoMoviePose = props.referencePose ?? props.pose;
  const authoredJoints: prepareChainFit.IArticulation =
    fixed?.authoredJoints ?? lastJoints(props.pose, props.chain);
  const referenceJoints: prepareChainFit.IArticulation =
    referencePose === props.pose
      ? authoredJoints
      : lastJoints(referencePose, props.chain);
  const retainedJoints: readonly IAutoMovieJointPose[] =
    fixed?.retainedJoints ??
    props.pose.joints.filter(
      (joint: IAutoMovieJointPose): boolean =>
        joint.bone !== props.chain.upper && joint.bone !== props.chain.lower,
    );

  /*
   * Preserve raw FK admission unless the caller supplies its genuine immutable
   * rig.
   */
  const prepareBones = (
    requested: readonly AutoMovieHumanoidBone[],
  ): ((resolved: IAutoMoviePose) => IAutoMovieResolvedBones) => {
    if (poseResolution === undefined)
      return prepareBoneMap(
        props.skeleton,
        props.topology,
        props.jointAxes,
        props.restFrames,
      );
    const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
      poseResolution.prepareBones(requested);
    return (resolved: IAutoMoviePose): IAutoMovieResolvedBones =>
      demand.map(resolved);
  };
  const effectorIndex: number = AutoMovieEngineBoneIndex[props.chain.effector];
  const lowerIndex: number = AutoMovieEngineBoneIndex[props.chain.lower];
  const readSource: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    prepareBones([props.chain.effector]);
  const readReference: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    prepareBones([props.chain.lower]);

  /*
   * The effector of the source pose, admitting every joint of it.
   */
  const authored: () => IAutoMovieVector3 =
    fixed?.authored ??
    ((): IAutoMovieVector3 =>
      (readAuthored === undefined ? readSource(props.pose) : readAuthored())[
        effectorIndex
      ]!.worldPosition);
  const admits: ((source: IAutoMoviePose) => boolean) | undefined =
    poseResolution === undefined
      ? undefined
      : AutoMovieEngineSkeletonPose.prepareAdmitPreparedSkeletonPoseSource(
          poseResolution,
        );

  /*
   * The source's pose with the chain's two articulations replaced.
   */
  function pose(
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMoviePose {
    return { ...props.pose, joints: [...retainedJoints, upper, lower] };
  }

  return {
    props,
    prepared,
    rig,
    authoredJoints,
    referenceJoints,
    retainedJoints,
    admitSource:
      fixed?.admitSource ??
      ((): void => {
        if (admits === undefined || !admits(props.pose)) authored();
      }),
    articulation:
      fixed !== undefined
        ? fixed.articulation
        : prepared === null
          ? null
          : AutoMovieEngineKinematicsChains.prepareTwoBoneChainArticulation({
              upper: prepared.upper,
              lower: prepared.lower,
              end: prepared.end,
            }),
    pose,
    clampUpper: rig.clamp(props.chain.upper),
    clampLower: rig.clamp(props.chain.lower),
    orient: prepareOrientChainEffector(props, prepared ?? undefined, rig),
    authored,
    referenceLower: (): IAutoMovieResolvedBone =>
      readReference(pose(referenceJoints.upper, referenceJoints.lower))[
        lowerIndex
      ]!,
  };
}

/*
 * Internal source records and lazy rig data for one unchanged fit operation.
 */
export namespace prepareChainFit {
  /*
   * The chain's two joint records of one pose.
   */
  export interface IArticulation {
    /*
     * The pose's last record of the root joint, or null angles.
     */
    upper: IAutoMovieJointPose;

    /*
     * The pose's last record of the mid joint, or null angles.
     */
    lower: IAutoMovieJointPose;
  }

  /*
   * Fixed source request and readings; callers keep all dependencies
   * unchanged until release.
   */
  export interface IWorkspace {
    /*
     * Fixed source request with actual skeleton-declared axes taking
     * precedence.
     */
    props: Omit<IAutoMovieFitChainToTargetProps, "target">;

    /*
     * Exact chain geometry and domains, or null for an inadmissible chain.
     */
    prepared: IAutoMoviePreparedChainPlant | null;

    /*
     * The chain's articulation in the source pose, borrowed from it.
     */
    authoredJoints: IArticulation;

    /*
     * The chain's articulation in the reference pose, or the source's where no
     * reference was supplied.
     */
    referenceJoints: IArticulation;

    /*
     * The source's joints other than the chain's two, in their order.
     */
    retainedJoints: readonly IAutoMovieJointPose[];

    /*
     * One lazy preparation shared by all bend/orientation targets of this
     * source.
     */
    rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig;

    /*
     * Actually admit the unchanged complete source/root without demanding an
     * unused authored effector frame. A genuine immutable rig with its original
     * own data-method retains all joint/clinical admission with empty FK
     * demand. Unknown/replaced readers and raw callers keep the full authored
     * read.
     */
    admitSource(): void;

    /*
     * Fixed source triangle geometry, read at each target's analytic solve,
     * which owns its own reach geometry.
     */
    articulation: AutoMovieEngineKinematicsChains.ITwoBonePrepared | null;

    /*
     * Fresh pose and joint array with the fixed source's ordered non-bend
     * prefix, then the two supplied articulations.
     */
    pose(
      upper: IAutoMovieJointPose,
      lower: IAutoMovieJointPose,
    ): IAutoMoviePose;

    /*
     * The rig's clamps of the chain's root and mid joints.
     */
    clampUpper: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
    clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

    /*
     * The orientation of a fitted pose's effector.
     */
    orient: prepareOrientChainEffector.IOrientChainEffector;

    /*
     * The source effector's position, model metres, read after analytic target
     * admission; it admits every joint of the source.
     */
    authored(): IAutoMovieVector3;

    /*
     * The reference mid frame under the unchanged source root and non-chain
     * pose.
     */
    referenceLower(): IAutoMovieResolvedBone;
  }
}

/*
 * A pose's last record of each of the chain's two bones, or null angles where
 * it has none.
 */
function lastJoints(
  pose: IAutoMoviePose,
  chain: IAutoMovieFitChainToTargetProps["chain"],
): prepareChainFit.IArticulation {
  let upper: IAutoMovieJointPose = {
    bone: chain.upper,
    flexion: null,
    abduction: null,
    twist: null,
  };
  let lower: IAutoMovieJointPose = {
    bone: chain.lower,
    flexion: null,
    abduction: null,
    twist: null,
  };
  for (const joint of pose.joints)
    if (joint.bone === chain.upper) upper = joint;
    else if (joint.bone === chain.lower) lower = joint;
  return { upper, lower };
}
