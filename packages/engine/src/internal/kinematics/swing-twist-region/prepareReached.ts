import type { IAutoMovieAngleRange, IAutoMovieJointConstraint, IAutoMovieQuaternion, IAutoMovieRestFrame, IAutoMovieSwingTwistBasis, IAutoMovieVector3 } from "@automovie/interface";

import { prepareToClinicalAngle } from "../../joint-rom/prepareToClinicalAngle";
import { prepareToRigAngle } from "../../joint-rom/prepareToRigAngle";
import { rotateVector } from "../../rotation/quaternion";
import { prepareNearestAngleAlias } from "../../rotation/rotationOperations";
import { clamp } from "../../scalar-arithmetic/scalarArithmetic/clamp";
import { cross, dot, length } from "../../vectors/vector3";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { flat } from "./flat";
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
  return (direction: IAutoMovieVector3): boolean => {
    const first: number =
      Math.asin(
        clamp(
          dot(direction, basis.a) / across,
          -1,
          1,
        ),
      ) * RAD2DEG;
    const projected: IAutoMovieVector3 = flat(direction, basis.a);
    for (const f of [first, 180 - first]) {
      // A branch outside the flexion interval is unreachable for every abduction.
      const clinical: number = flexionAlias(clinicalFlexion(f)!);
      if (clinical < flexion.min || clinical > flexion.max) continue;
      const swung: IAutoMovieVector3 = rotateVector(
        flexed(f),
        basis.u,
      );
      const from: IAutoMovieVector3 = flat(swung, basis.a);
      const to: IAutoMovieVector3 = projected;
      if (
        length(from) < 1e-9 ||
        length(to) < 1e-9
      ) {
        // On the abduction axis any abduction keeps the direction.
        for (const a of [
          abduction.min,
          abduction.max,
          (abduction.min + abduction.max) / 2,
        ])
          if (admits(clinical, rigAbduction(a)!)) return true;
        continue;
      }
      const a: number =
        Math.atan2(
          dot(
            basis.a,
            cross(from, to),
          ),
          dot(from, to),
        ) * RAD2DEG;
      if (admits(clinical, a)) return true;
    }
    return false;
  };
}
