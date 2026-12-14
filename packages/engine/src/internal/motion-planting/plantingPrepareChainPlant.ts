import {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  type IAutoMovieBone,
  type IAutoMovieFitChainToTargetProps,
  type IAutoMovieJointAxes,
  type IAutoMovieJointPose,
  type IAutoMovieJointRotationDomain,
  type IAutoMoviePose,
  type IAutoMoviePreparedChainPlant,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  type IAutoMovieResolvedBones,
  type IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { validateClinicalJointAxesBasis } from "../kinematics/joint-axes/validateClinicalJointAxesBasis";
import { isDescendant as resolveChainEffectorBaseRotationIsDescendant } from "../motion-chain/resolve-chain-effector-base-rotation/isDescendant";
import { prepareFromPrepared } from "../motion-chain/resolve-chain-effector-base-rotation/prepareFromPrepared";
import { prepareBoneMap } from "../motion-retargeting/prepareBoneMap";

/**
 * Prepare a rig's two-bone chain, read under a pose: the pose-dependent frames
 * of a reachable chain, or null.
 */
export function plantingPrepareChainPlant(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "chain" | "topology" | "jointAxes" | "restFrames"
  >,
  poseResolution: (IAutoMovieSkeletonPoseResolution.IRig) | undefined,
): (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null {
  const { chain } = props;
  const upperIndex: number = AutoMovieEngineBoneIndex[chain.upper];
  const lowerIndex: number = AutoMovieEngineBoneIndex[chain.lower];
  const effectorIndex: number = AutoMovieEngineBoneIndex[chain.effector];
  const requested: AutoMovieHumanoidBone[] = [
    chain.upper,
    chain.lower,
    chain.effector,
  ];
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
    poseResolution?.prepareBones(requested);
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    demand === undefined
      ? prepareBoneMap(
          props.skeleton,
          props.topology,
          props.jointAxes,
          props.restFrames,
          requested,
        )
      : (pose: IAutoMoviePose): IAutoMovieResolvedBones => demand.map(pose);
  const descends: boolean =
    resolveChainEffectorBaseRotationIsDescendant(
      props.topology,
      chain.upper,
      chain.lower,
    ) !== false &&
    resolveChainEffectorBaseRotationIsDescendant(
      props.topology,
      chain.lower,
      chain.effector,
    ) !== false;
  function domainOf(
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieJointRotationDomain {
    return {
      bone,
      constraint: readJointRomConstraint(
        bone,
        props.skeleton.bones.find(
          (candidate: IAutoMovieBone): boolean => candidate.bone === bone,
        )?.constraint ?? null,
      ),
    };
  }
  const upperDomain: IAutoMovieJointRotationDomain = domainOf(chain.upper);
  const lowerDomain: IAutoMovieJointRotationDomain = domainOf(chain.lower);
  const axes: IAutoMovieJointAxes =
    props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes;

  // Axes the basis refuses are refused at the read, after the pose's own
  // admission and the chain's.
  const hinge: IAutoMovieVector3 | undefined =
    validateClinicalJointAxesBasis(
      axes,
      "prepareChainPlant axes",
    ).length === 0
      ? normalizeClinicalJointAxes(
          axes,
          "prepareChainPlant axes",
        ).flexion
      : undefined;
  const baseRotation: ReturnType<
    typeof prepareFromPrepared
  > = prepareFromPrepared(props, poseResolution);
  return (pose: IAutoMoviePose): IAutoMoviePreparedChainPlant | null => {
  // The limb at rest under the current parent pose: zero its own articulation
  // so the recovered world rotations carry the torso pose but not the limb's.
    const zeroed: IAutoMoviePose = {
    skeleton: pose.skeleton,
    root: pose.root,
    joints: pose.joints.filter(
      (j: IAutoMovieJointPose): boolean =>
        j.bone !== chain.upper && j.bone !== chain.lower,
    ),
  };
    const resolved: IAutoMovieResolvedBones = resolve(zeroed);
    const upper: IAutoMovieResolvedBone | undefined = resolved[upperIndex];
    const lower: IAutoMovieResolvedBone | undefined = resolved[lowerIndex];
    const effector: IAutoMovieResolvedBone | undefined =
    resolved[effectorIndex];
    if (upper === undefined || lower === undefined || effector === undefined)
    return null;
    if (!descends) return null;

    const upperInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      upper.worldRotation,
    );
    const lowerInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      lower.worldRotation,
    );

  // The same fixed-frame recovery serves readers that already resolved the
  // authored pose, so standalone FK admission need not be reordered.
    const effectorBaseRotation: IAutoMovieQuaternion = baseRotation(
      pose,
      lower,
      effector,
      lowerInverse,
    );
    return {
    chain,
    upper,
    lower,
    upperDomain,
    lowerDomain,
    end: effector.worldPosition,
    hinge: AutoMovieEngineQuaternion.rotateVector(
      lower.worldRotation,
      hinge ??
        normalizeClinicalJointAxes(
          axes,
          "prepareChainPlant axes",
        ).flexion,
    ),
    lowerOffset: AutoMovieEngineQuaternion.rotateVector(
      upperInverse,
      AutoMovieEngineVector3.subtract(
        lower.worldPosition,
        upper.worldPosition,
      ),
    ),
    lowerRotation: AutoMovieEngineQuaternion.multiply(
      upperInverse,
      lower.worldRotation,
    ),
    effectorOffset: AutoMovieEngineQuaternion.rotateVector(
      lowerInverse,
      AutoMovieEngineVector3.subtract(
        effector.worldPosition,
        lower.worldPosition,
      ),
    ),
    effectorBaseRotation,
  };
  };
}
