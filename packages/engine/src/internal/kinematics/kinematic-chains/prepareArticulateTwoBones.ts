import type {
  IAutoMovieQuaternion,
  IAutoMovieTwoBoneArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  inverse,
  multiply,
  rotateVector,
} from "../../rotation/quaternion";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import {
  add,
  cross,
  length,
  normalize,
  scale,
  subtract,
} from "../../vectors/vector3";
import type { ITwoBoneSource } from "./ITwoBoneSource";
import type { ITwoBoneTarget } from "./ITwoBoneTarget";
import { POLE } from "./POLE";
import { POLE_FALLBACK } from "./POLE_FALLBACK";

/** Prepare one source's two-bone candidates in the original admission order. */
export function prepareArticulateTwoBones(
  source: ITwoBoneSource,
): (
  target: ITwoBoneTarget,
  bendNormal?: IAutoMovieVector3,
) => IAutoMovieTwoBoneArticulation {
  return (
    target: ITwoBoneTarget,
    bendNormal?: IAutoMovieVector3,
  ): IAutoMovieTwoBoneArticulation => {
    const axis: IAutoMovieVector3 = target.axis;

  // Bend plane: the caller's explicit normal when it has one, else normal ⟂
  // (reach axis, world-down pole). The upper segment lifts by `lift` off the
  // axis in this plane, displacing the mid joint toward the pole.
    let normal: IAutoMovieVector3 =
    bendNormal ?? cross(axis, POLE);
    if (length(normal) < 1e-6) normal = cross(axis, POLE_FALLBACK);
    normal = normalize(normal);

    const upperDir: IAutoMovieVector3 = rotateVector(
      axisAngle(normal, target.lift),
      axis,
    );
    const midJoint: IAutoMovieVector3 = add(
      source.root,
      scale(upperDir, source.l1),
    );
    const foreDir: IAutoMovieVector3 = normalize(
      subtract(target.point, midJoint),
    );

  // Root joint: world delta taking the rest upper dir onto upperDir, lowered
  // into the bone-local articulation (restWorld⁻¹ · Δ · restWorld).
    const rsu: IAutoMovieQuaternion = source.frames.upper.worldRotation;
    const du: IAutoMovieQuaternion = source.aimUpper(upperDir);
    const upper: IAutoMovieQuaternion = multiply(
      source.upperInverse,
      multiply(du, rsu),
    );

  // Mid joint: worldRot(L) = du · Rsl · articL, so the fore segment's local
  // axis (Rsl⁻¹ · restForeDir) must rotate onto (Rsl⁻¹ · du⁻¹ · foreDir).
    const rslInv: IAutoMovieQuaternion = source.lowerInverse;
    const localGoal: IAutoMovieVector3 = rotateVector(
      rslInv,
      rotateVector(inverse(du), foreDir),
    );
    return { upper, lower: source.aimLower(localGoal) };
  };
}
