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
 *
 * Source: `rpiRobotics/stereo-sew@d691747803` (BSD-3-Clause),
 * `IK_helpers/sew_stereo.m:13-72` (Elias & Wen, IEEE T-RO 2024).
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
  const referenceTangent = Q.rotateVector(owner.root.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const stereo = Swivel.prepareStereographicSwivel(
    singularityPole,
    referenceTangent,
  );
  const baseForward = stereo.forward(shoulderWorld, basePole, wristPosition);
  const actualForward = stereo.forward(
    shoulderWorld,
    actualElbow,
    wristPosition,
  );
  if (baseForward && actualForward) {
    return MathOps.shortestDegrees(
      (actualForward.psiRadians - baseForward.psiRadians) / Q.DEG2RAD,
    );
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
