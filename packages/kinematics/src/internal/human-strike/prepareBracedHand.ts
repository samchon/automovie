import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range, AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Quaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import type { IRig } from "../performance/retainedRigs";
import type { IStrikePlan } from "./IStrikePlan";

/**
 * The world attitude of a hand whose wrist and forearm are locked, for a striking
 * point at a place.
 *
 * A locked wrist extends the elbow's second link up to the striking point, so the
 * arm is one chain of two links.
 */
export function prepareBracedHand(
  rig: IRig | undefined,
  side: AutoMovieHumanSide,
  posture: NonNullable<IStrikePlan["brace"]>,
  point: Vector,
): ((owner: Reader.ISubject, target: Vector, pole: Vector) => Quaternion | null) | undefined {
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const end = `${side}Hand` as const;
  const wrist = rig?.skeleton?.bones.find((bone) => bone.bone === end);
  const elbow = rig?.skeleton?.bones.find((bone) => bone.bone === lower);
  if (!rig?.human || !wrist || !elbow || wrist.parent !== lower || elbow.parent !== upper) return;
  const wristAxes = wrist.axes ?? Axes[end], elbowAxes = elbow.axes ?? Axes[lower];
  const { flexion, twist } = posture;
  const limit = (wrist.constraint ?? Range[end])?.flexion;
  const roll = (elbow.constraint ?? Range[lower])?.twist;
  if (!wristAxes || !elbowAxes || !limit || !roll ||
      flexion < limit.min || flexion > limit.max || twist < roll.min || twist > roll.max) return;
  const brace = Joint.prepareJointToQuaternionOnBasis(wristAxes, Rest[end])({ flexion, abduction: 0, twist: 0 });
  const elbowAxis = Q.rotateVector(elbow.rest.rotation, V.scale(elbowAxes.flexion, Rest[lower]?.flexion?.sign ?? 1));
  const palm = Q.multiply(wrist.rest.rotation, brace);
  const hand = V.add(wrist.rest.translation, Q.rotateVector(palm, point));
  const turn = Joint.prepareJointToQuaternionOnBasis(elbowAxes, Rest[lower])({ flexion: 0, abduction: 0, twist });
  const forearm = Q.multiply(elbow.rest.rotation, turn);
  const rotation = Q.multiply(forearm, palm);
  const chain = prepareLimbIK(elbow.rest.translation, Q.rotateVector(forearm, hand), {
    axis: elbowAxis, branch: 1, minimum: -Math.PI, maximum: Math.PI,
  });
  if (!chain.success) return;
  return function aim(owner: Reader.ISubject, target: Vector, pole: Vector): Quaternion | null {
    const shoulder = owner.bones?.[Index[upper]];
    if (!shoulder) return null;
    const from = Rigid.preparePoint(owner.root)(shoulder.worldPosition);
    const solved = chain.solve({ point: V.subtract(target, from), pole: V.subtract(pole, from), weight: 1, twistRadians: 0 });
    return solved.success ? Q.multiply(Q.multiply(solved.upper, solved.lower), rotation) : null;
  };
}
