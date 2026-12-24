import {
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Non-singular anatomical bend pole for an entered two-link limb.
 *
 * A straight resting arm or leg has its middle joint collinear with the
 * proximal-to-distal line, leaving no unique bend plane. Offset the pole
 * along the distal link crossed with the middle joint's clinical flexion axis
 * by half the distal link length so the bend plane stays well conditioned
 * across every stature and posture.
 */
export function enteredLimbPole(
  owner: Pick<Reader.ISubject, "root" | "bones">,
  limb: AutoMovieHumanLimb,
): Vector | undefined {
  const side = limb.startsWith("left") ? "left" : "right";
  const arm = limb.endsWith("Arm");
  const lower: AutoMovieHumanoidBone = arm
    ? `${side}LowerArm`
    : `${side}LowerLeg`;
  const end: AutoMovieHumanoidBone = arm ? `${side}Hand` : `${side}Foot`;
  const middle = owner.bones?.[Index[lower]];
  if (!middle) return undefined;
  const world = Rigid.preparePoint(owner.root);
  const enteredBend = world(middle.worldPosition);
  const tip = owner.bones?.[Index[end]];
  const flex = Axes[lower]?.flexion;
  if (tip && flex) {
    const sign = Rest[lower]?.flexion?.sign ?? 1;
    const localAxis = V.scale(flex, sign);
    const axisWorld = Q.rotateVector(
      Q.multiply(owner.root.rotation, middle.worldRotation),
      localAxis,
    );
    const link = V.subtract(world(tip.worldPosition), enteredBend);
    const linkLen = V.length(link);
    const perp = V.cross(link, axisWorld);
    const perpLen = V.length(perp);
    if (linkLen > 1e-6 && perpLen > 1e-6)
      return V.addScaled(enteredBend, V.scale(perp, 1 / perpLen), 0.5 * linkLen);
  }
  return enteredBend;
}
