import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareToClinicalAngle } from "../../joint-rom/prepareToClinicalAngle";
import { prepareToRigAngle } from "../../joint-rom/prepareToRigAngle";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { prepareNearestAngleAlias } from "../../rotation/rotationOperations";
import { clamp } from "../../scalar-arithmetic/scalarArithmetic/clamp";
import { prepareAdmits } from "./prepareAdmits";

/**
 * Prepare whether flexion and abduction reach a direction in either reading.
 *
 * Twist is zero and the swing cone applies. The caller maps its inner and
 * outer factors to flexion and abduction. Abduction keeps the part along its
 * own axis, so that part gives two flexions and an abduction for each.
 */
export function prepareReached(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  basis: IAutoMovieSwingTwistBasis.IBasis,
  across: number,
  flexed: (degrees: number) => IAutoMovieQuaternion,
  free: boolean,
): (direction: IAutoMovieVector3) => boolean {
  const flexion: IAutoMovieAngleRange = constraint.flexion!;
  const abduction: IAutoMovieAngleRange = constraint.abduction!;
  const clinicalFlexion: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.flexion);
  const admits: (f: number, rigAbduction: number) => boolean = prepareAdmits(
    constraint,
    frame,
    free,
    abduction,
  );
  const rigAbduction: (clinical: number | null) => number | null =
    prepareToRigAngle(frame?.abduction);
  const flexionAlias: (angle: number) => number =
    prepareNearestAngleAlias(flexion);
  const ax: number = basis.a.x;
  const ay: number = basis.a.y;
  const az: number = basis.a.z;
  const ux: number = basis.u.x;
  const uy: number = basis.u.y;
  const uz: number = basis.u.z;
  const fMin: number = flexion.min;
  const fMax: number = flexion.max;
  const aMinRig: number = rigAbduction(abduction.min)!;
  const aMaxRig: number = rigAbduction(abduction.max)!;
  const aMidRig: number = rigAbduction((abduction.min + abduction.max) / 2)!;
  const poleLen2: number = 1e-18;

  return (direction: IAutoMovieVector3): boolean => {
    const dx: number = direction.x;
    const dy: number = direction.y;
    const dz: number = direction.z;
    const da: number = dx * ax + dy * ay + dz * az;
    const first: number = Math.asin(clamp(da / across, -1, 1)) * RAD2DEG;
    const toX: number = dx - ax * da;
    const toY: number = dy - ay * da;
    const toZ: number = dz - az * da;
    const toLen2: number = toX * toX + toY * toY + toZ * toZ;
    const toNearPole: boolean = toLen2 < poleLen2;

    for (let branch: number = 0; branch < 2; ++branch) {
      const f: number = branch === 0 ? first : 180 - first;
      // A branch outside the flexion interval is unreachable for every abduction.
      const clinical: number = flexionAlias(clinicalFlexion(f)!);
      if (clinical < fMin || clinical > fMax) continue;
      const q: IAutoMovieQuaternion = flexed(f);
      const qx: number = q.x;
      const qy: number = q.y;
      const qz: number = q.z;
      const qw: number = q.w;
      const tx: number = 2 * (qy * uz - qz * uy);
      const ty: number = 2 * (qz * ux - qx * uz);
      const tz: number = 2 * (qx * uy - qy * ux);
      const swX: number = ux + qw * tx + (qy * tz - qz * ty);
      const swY: number = uy + qw * ty + (qz * tx - qx * tz);
      const swZ: number = uz + qw * tz + (qx * ty - qy * tx);
      const swA: number = swX * ax + swY * ay + swZ * az;
      const fromX: number = swX - ax * swA;
      const fromY: number = swY - ay * swA;
      const fromZ: number = swZ - az * swA;
      const fromLen2: number = fromX * fromX + fromY * fromY + fromZ * fromZ;
      if (fromLen2 < poleLen2 || toNearPole) {
        // On the abduction axis any abduction keeps the direction.
        if (
          admits(clinical, aMinRig) ||
          admits(clinical, aMaxRig) ||
          admits(clinical, aMidRig)
        )
          return true;
        continue;
      }
      const cx: number = fromY * toZ - fromZ * toY;
      const cy: number = fromZ * toX - fromX * toZ;
      const cz: number = fromX * toY - fromY * toX;
      const a: number =
        Math.atan2(
          ax * cx + ay * cy + az * cz,
          fromX * toX + fromY * toY + fromZ * toZ,
        ) * RAD2DEG;
      if (admits(clinical, a)) return true;
    }
    return false;
  };
}
