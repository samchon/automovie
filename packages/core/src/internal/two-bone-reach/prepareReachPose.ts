import {
  AutoMovieGeometryHumanoidRomOperations,
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedArticulation,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHingedArmArticulation } from "../hinged-arm-articulation/prepareHingedArmArticulation";

import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "@automovie/geometry";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;

import { clinicalDeviation } from "../pose-resolution/clinicalDeviation";
import { prepareJointReader } from "../pose-resolution/prepareJointReader";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareResolvePose = SharedKinematics.prepareResolvePose;
import type { IClinicalJoint } from "./IClinicalJoint";
import type { IHingedArmSolve } from "./IHingedArmSolve";
import type { IReachPoseScoreResult } from "./IReachPoseScoreResult";
import { armChainFault } from "./armChainFault";

const HUMANOID_REST_FRAMES = AutoMovieGeometryHumanoidRomOperations.HUMANOID_REST_FRAMES;
const prepareJointRomOvershoot = AutoMovieGeometryJointRomOperations.prepareJointRomOvershoot;
const prepareHingedArmSwivel = AutoMovieGeometryKinematicsOperations.prepareHingedArmSwivel;
const HUMANOID_JOINT_AXES = AutoMovieGeometryKinematicsOperations.HUMANOID_JOINT_AXES;
const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;

export function prepareReachPose(
  skeleton: IAutoMovieSkeleton,
  side: "left" | "right",
  restFrames: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  > = HUMANOID_REST_FRAMES,
): (target: IAutoMovieVector3) => IAutoMoviePose | null {
  if (side !== "left" && side !== "right") return (): null => null;

  const upperName: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperArm" : "rightUpperArm";
  const lowerName: AutoMovieHumanoidBone =
    side === "left" ? "leftLowerArm" : "rightLowerArm";
  const handName: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  function declared(name: AutoMovieHumanoidBone): IAutoMovieBone | undefined {
    return skeleton.bones.find(
      (bone: IAutoMovieBone): boolean => bone.bone === name,
    );
  }
  const upperBone: IAutoMovieBone | undefined = declared(upperName);
  const lowerBone: IAutoMovieBone | undefined = declared(lowerName);
  const handBone: IAutoMovieBone | undefined = declared(handName);

  // The solve rotates the hand's rest offset in the lower arm's frame and the
  // lower arm's offset in the upper arm's frame, so they must be one chain.
  if (
    upperBone === undefined ||
    lowerBone === undefined ||
    handBone === undefined ||
    lowerBone.parent !== upperName ||
    handBone.parent !== lowerName
  )
    return (): null => null;

  // A rig whose elbow flexion is a roll has no reach shell to solve against.
  // Refused HERE, at the point of use, never at authoring time: the humanoid
  // bone enum is the only vocabulary the surface has, so a retargeted
  // quadruped's front legs legitimately ride the arm chains.
  if (armChainFault(skeleton, side) !== null) return (): null => null;

  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxes(skeleton, HUMANOID_JOINT_AXES);
  const [upper]: IAutoMovieResolvedBone[] =
    prepareResolvePose(
      skeleton,
      axes,
      undefined,
      undefined,
      [upperName],
    )({ skeleton: skeleton.id, root: null, joints: [] });
  if (upper === undefined) return (): null => null;

  // Every arm bone is present in the humanoid axis table by construction, and
  // a declaration only replaces an entry.
  const upperAxes: IAutoMovieJointAxes = axes[upperName]!;
  const lowerAxes: IAutoMovieJointAxes = axes[lowerName]!;
  const upperConstraint: IAutoMovieJointConstraint | null =
    readJointRomConstraint(upperName, upperBone.constraint);
  const lowerConstraint: IAutoMovieJointConstraint | null =
    readJointRomConstraint(lowerName, lowerBone.constraint);
  const upperDomain: IAutoMovieJointRotationDomain = {
    bone: upperName,
    constraint: upperConstraint,
  };
  const lowerDomain: IAutoMovieJointRotationDomain = {
    bone: lowerName,
    constraint: lowerConstraint,
  };

  const readUpper: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles = prepareJointReader(
    upperAxes,
    restFrames[upperName],
    upperDomain,
  );
  const readLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles = prepareJointReader(
    lowerAxes,
    restFrames[lowerName],
    lowerDomain,
  );
  const upperOvershoot: (joint: IAutoMovieJointPose) => number =
    prepareJointRomOvershoot(upperName, upperConstraint);
  const lowerOvershoot: (joint: IAutoMovieJointPose) => number =
    prepareJointRomOvershoot(lowerName, lowerConstraint);
  function jointsOf(
    upperDelta: IAutoMovieQuaternion,
    lowerDelta: IAutoMovieQuaternion,
  ): [IClinicalJoint, IClinicalJoint] {
    return [
      { bone: upperName, ...readUpper(upperDelta) },
      { bone: lowerName, ...readLower(lowerDelta) },
    ];
  }

  // Scored through the same clinical decomposition the result is reported
  // in, so the candidate the solver picks is the candidate `validatePose`
  // will grade.
  function score(
    upperDelta: IAutoMovieQuaternion,
    lowerDelta: IAutoMovieQuaternion,
  ): IReachPoseScoreResult {
    const [upperJoint, lowerJoint]: [
      IClinicalJoint,
      IClinicalJoint,
    ] = jointsOf(upperDelta, lowerDelta);
    return {
      overshoot: upperOvershoot(upperJoint) + lowerOvershoot(lowerJoint),
      deviation:
        clinicalDeviation(upperJoint) +
        clinicalDeviation(lowerJoint),
    };
  }
  const chain: IAutoMovieHingedArmSwivel.IPrepared =
    prepareHingedArmSwivel({
      midOffset: lowerBone.rest.translation,
      midRest: lowerBone.rest.rotation,
      endOffset: handBone.rest.translation,
      hinge: lowerAxes.flexion,
    })(upper);
  const solve: IHingedArmSolve =
    prepareHingedArmArticulation({});
  return (target: IAutoMovieVector3): IAutoMoviePose | null => {
    const articulation: IAutoMovieHingedArticulation | null = solve({
      prepared: chain.target(target),
      score,
    });
    return articulation === null
      ? null
      : {
          skeleton: skeleton.id,
          root: null,
          joints: jointsOf(articulation.upper, articulation.lower),
        };
  };
}
