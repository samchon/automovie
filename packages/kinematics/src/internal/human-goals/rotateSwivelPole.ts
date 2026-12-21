import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySwivelArcsOperations as Swivel,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { enteredLimbPole } from "../human-action/enteredLimbPole";

/**
 * Measure the signed stereographic swivel angle (degrees, in `[-180, 180]`)
 * from `enteredLimbPole(owner, side)` to `actualElbow` about the
 * shoulder-to-wrist chord. Exact inverse of `rotateSwivelPole`.
 */
export function measureSwivelOffsetDegrees(
  owner: Pick<Reader.ISubject, "root" | "bones">,
  side: AutoMovieHumanSide,
  wristPosition: Vector,
  actualElbow: Vector,
): number | undefined {
  const limb = `${side}Arm` as const;
  const lower = `${side}LowerArm` as const;
  const upper = `${side}UpperArm` as const;
  const middle = owner.bones?.[Index[lower]];
  const basePole = enteredLimbPole(owner, limb)
    ?? (middle ? Rigid.preparePoint(owner.root)(middle.worldPosition) : undefined);
  const shoulder = owner.bones?.[Index[upper]];
  if (!basePole || !shoulder) return undefined;
  const shoulderWorld = Rigid.preparePoint(owner.root)(shoulder.worldPosition);
  const chord = V.subtract(wristPosition, shoulderWorld);
  if (V.length(chord) <= 1e-6) return undefined;
  const singularityPole = Q.rotateVector(owner.root.rotation, {
    x: side === "left" ? -1 : 1,
    y: 0,
    z: -1,
  });
  const referenceTangent = Q.rotateVector(owner.root.rotation, { x: 0, y: 1, z: 0 });
  const stereo = Swivel.prepareStereographicSwivel(singularityPole, referenceTangent);
  const baseForward = stereo.forward(shoulderWorld, basePole, wristPosition);
  const actualForward = stereo.forward(shoulderWorld, actualElbow, wristPosition);
  if (baseForward && actualForward) {
    return MathOps.shortestDegrees((actualForward.psiRadians - baseForward.psiRadians) / Q.DEG2RAD);
  }
  const chordLen = V.length(chord);
  const axis = V.scale(chord, 1 / chordLen);
  const vBase = V.subtract(basePole, shoulderWorld);
  const vAct = V.subtract(actualElbow, shoulderWorld);
  const pBase = V.addScaled(vBase, axis, -V.dot(vBase, axis));
  const pAct = V.addScaled(vAct, axis, -V.dot(vAct, axis));
  if (V.length(pBase) <= 1e-6 || V.length(pAct) <= 1e-6) return undefined;
  const sin = V.dot(axis, V.cross(pBase, pAct));
  const cos = V.dot(pBase, pAct);
  return MathOps.shortestDegrees(Math.atan2(sin, cos) / Q.DEG2RAD);
}

/**
 * Rotate the non-singular entered elbow bend pole about the shoulder-to-wrist
 * chord by `swivelDegrees` using singularity-free stereographic SEW swivel
 * parameterization anchored with singularity pole `R` medial-posterior inside
 * the torso (outside the reachable arm workspace) and superior reference
 * tangent `V`.
 *
 * Source: `rpiRobotics/stereo-sew@d691747803` (BSD-3-Clause),
 * `IK_helpers/sew_stereo.m:13-72` (Elias & Wen, IEEE T-RO 2024);
 * two-bone pole rotation follows `ozz-animation@744eb9d`
 * `ik_two_bone_job.cc:231-279`.
 *
 * At `swivelDegrees === 0`, returns `enteredLimbPole` directly with zero
 * overhead on fast-path controls.
 */
export function rotateSwivelPole(
  owner: Pick<Reader.ISubject, "root" | "bones">,
  side: AutoMovieHumanSide,
  wristPosition: Vector,
  swivelDegrees: number,
): Vector | undefined {
  const limb = `${side}Arm` as const;
  const lower = `${side}LowerArm` as const;
  const upper = `${side}UpperArm` as const;
  const middle = owner.bones?.[Index[lower]];
  const basePole = enteredLimbPole(owner, limb)
    ?? (middle ? Rigid.preparePoint(owner.root)(middle.worldPosition) : undefined);
  if (!basePole || swivelDegrees === 0) return basePole;
  const shoulder = owner.bones?.[Index[upper]];
  if (!shoulder) return basePole;
  const shoulderWorld = Rigid.preparePoint(owner.root)(shoulder.worldPosition);
  const chord = V.subtract(wristPosition, shoulderWorld);
  const chordLength = V.length(chord);
  if (chordLength <= 1e-6) return basePole;
  const poleRadius = Math.max(V.distance(shoulderWorld, basePole), 0.1);
  // Place the stereographic singularity pole R medial-posterior inside the
  // torso so overhead (+Y), downward (-Y), forward (+Z), and lateral (+-X)
  // arm reaches remain completely singularity-free.
  const singularityPole = Q.rotateVector(owner.root.rotation, {
    x: side === "left" ? -1 : 1,
    y: 0,
    z: -1,
  });
  const referenceTangent = Q.rotateVector(owner.root.rotation, { x: 0, y: 1, z: 0 });
  const stereo = Swivel.prepareStereographicSwivel(singularityPole, referenceTangent);
  const forward = stereo.forward(shoulderWorld, basePole, wristPosition);
  if (forward) {
    const direction = stereo.poleAt(shoulderWorld, wristPosition, forward.psiRadians + swivelDegrees * Q.DEG2RAD);
    if (direction) {
      return V.addScaled(shoulderWorld, direction, poleRadius);
    }
  }
  const axis = V.scale(chord, 1 / chordLength);
  const offset = V.subtract(basePole, shoulderWorld);
  return V.add(shoulderWorld, Q.rotateVector(Q.prepareAxisAngle(axis)(swivelDegrees), offset));
}
