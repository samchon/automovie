import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { enteredLimbPole } from "../human-action/enteredLimbPole";

/**
 * Rotate the non-singular entered elbow bend pole about the shoulder-to-wrist
 * chord by `swivelDegrees` (ozz-animation@744eb9d `ik_two_bone_job.cc:231-279`).
 *
 * At `swivelDegrees === 0`, this returns `enteredLimbPole` directly with zero
 * hardcoded lateral direction assumptions.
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
  const axis = V.scale(chord, 1 / chordLength);
  const offset = V.subtract(basePole, shoulderWorld);
  return V.add(shoulderWorld, Q.rotateVector(Q.prepareAxisAngle(axis)(swivelDegrees), offset));
}
