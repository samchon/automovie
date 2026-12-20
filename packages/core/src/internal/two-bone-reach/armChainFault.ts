import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieArmChainFault,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PARALLEL_SINE } from "./PARALLEL_SINE";
import { axisText } from "./axisText";

const HUMANOID_JOINT_AXES = AutoMovieGeometryKinematicsOperations.HUMANOID_JOINT_AXES;
const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;
const cross = AutoMovieGeometryVector3.cross;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;

export function armChainFault(
  skeleton: IAutoMovieSkeleton,
  side: "left" | "right",
  jointAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  > = HUMANOID_JOINT_AXES,
): IAutoMovieArmChainFault | null {
  const lowerName: AutoMovieHumanoidBone =
    side === "left" ? "leftLowerArm" : "rightLowerArm";
  const handName: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";

  const hand: IAutoMovieBone | undefined = skeleton.bones.find(
    (bone: IAutoMovieBone): boolean => bone.bone === handName,
  );
  if (hand === undefined || hand.parent !== lowerName) return null;

  // The mid joint's articulation is applied INSIDE the bone's rest rotation
  // (`worldRot = parentWorld · rest · articulation`), so it rotates the hand's
  // rest offset directly: both vectors are read in that one bone-local frame.
  const fore: IAutoMovieVector3 = hand.rest.translation;
  const foreLength: number = length(fore);
  if (foreLength < 1e-6) return null;

  const flexion: IAutoMovieVector3 | undefined =
    skeletonJointAxes(skeleton, jointAxes)[
      lowerName
    ]?.flexion;
  if (flexion === undefined) return null;
  const hingeLength: number = length(flexion);
  if (hingeLength < 1e-6) return null;

  const sine: number = length(cross(normalize(flexion), normalize(fore)));
  if (sine >= PARALLEL_SINE) return null;

  return {
    side,
    bone: lowerName,
    reason:
      `${lowerName} cannot bend this arm: its flexion axis (${axisText(flexion)}) is parallel to the ` +
      `forearm's own rest direction (${axisText(fore)}), so elbow flexion rolls the forearm along its ` +
      `length and never moves the hand. The humanoid arm axes place flexion off the bone's length for a ` +
      `rig resting in the canonical T-pose (arms along local ±X); an arm resting ALONG its flexion axis ` +
      `has no reach shell, only a fixed radius, so no arm IK pose can be solved for it.`,
  };
}
