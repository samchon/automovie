import type {
  IAutoMovieQuaternion,
  IAutoMovieTwoBoneArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryRotationOperations } from "../../../operations/AutoMovieGeometryRotationOperations";
import type { ITwoBoneSource } from "./ITwoBoneSource";
import type { ITwoBoneTarget } from "./ITwoBoneTarget";
import { POLE } from "./POLE";
import { POLE_FALLBACK } from "./POLE_FALLBACK";

const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const axisAngle = AutoMovieGeometryRotationOperations.axisAngle;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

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
    // A reach along the pole leaves nothing but the rounding of its direction.
    if (length(normal) <= (bendNormal === undefined ? target.slack : 0))
      normal = cross(axis, POLE_FALLBACK);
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
