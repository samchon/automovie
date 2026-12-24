import {
  AutoMovieGeometryBoneIndex as Index,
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
  anchorPole?: Vector,
): Vector | undefined {
  const limb = `${side}Arm` as const;
  const lower = `${side}LowerArm` as const;
  const upper = `${side}UpperArm` as const;
  const middle = owner.bones?.[Index[lower]];
  const basePole = anchorPole
    ?? enteredLimbPole(owner, limb)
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
  const referenceTangent = Q.rotateVector(owner.root.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const stereo = Swivel.prepareStereographicSwivel(
    singularityPole,
    referenceTangent,
  );
  const forward = stereo.forward(shoulderWorld, basePole, wristPosition);
  if (forward) {
    const direction = stereo.poleAt(
      shoulderWorld,
      wristPosition,
      forward.psiRadians + swivelDegrees * Q.DEG2RAD,
    );
    if (direction) {
      return V.addScaled(shoulderWorld, direction, poleRadius);
    }
  }
  const axis = V.scale(chord, 1 / chordLength);
  const offset = V.subtract(basePole, shoulderWorld);
  return V.add(
    shoulderWorld,
    Q.rotateVector(Q.prepareAxisAngle(axis)(swivelDegrees), offset),
  );
}
