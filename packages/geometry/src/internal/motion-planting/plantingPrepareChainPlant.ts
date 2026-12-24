import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import { AutoMovieGeometryBoneIndex } from "../../kinematics/skeleton/AutoMovieGeometryBoneIndex";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;

import { isDescendant as resolveChainEffectorBaseRotationIsDescendant } from "../motion-chain/resolve-chain-effector-base-rotation/isDescendant";
import { prepareFromPrepared } from "../motion-chain/resolve-chain-effector-base-rotation/prepareFromPrepared";
import { prepareBoneMap } from "../motion-retargeting/prepareBoneMap";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const validateClinicalJointAxesBasis = AutoMovieGeometryKinematicsOperations.validateClinicalJointAxesBasis;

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
  const upperIndex: number = AutoMovieGeometryBoneIndex[chain.upper];
  const lowerIndex: number = AutoMovieGeometryBoneIndex[chain.lower];
  const effectorIndex: number = AutoMovieGeometryBoneIndex[chain.effector];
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
    props.jointAxes?.[chain.lower] ?? AutoMovieGeometryDefaultJointAxes;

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

    const upperInverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
      upper.worldRotation,
    );
    const lowerInverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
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
    hinge: AutoMovieGeometryQuaternion.rotateVector(
      lower.worldRotation,
      hinge ??
        normalizeClinicalJointAxes(
          axes,
          "prepareChainPlant axes",
        ).flexion,
    ),
    lowerOffset: AutoMovieGeometryQuaternion.rotateVector(
      upperInverse,
      AutoMovieGeometryVector3.subtract(
        lower.worldPosition,
        upper.worldPosition,
      ),
    ),
    lowerRotation: AutoMovieGeometryQuaternion.multiply(
      upperInverse,
      lower.worldRotation,
    ),
    effectorOffset: AutoMovieGeometryQuaternion.rotateVector(
      lowerInverse,
      AutoMovieGeometryVector3.subtract(
        effector.worldPosition,
        lower.worldPosition,
      ),
    ),
    effectorBaseRotation,
  };
  };
}
