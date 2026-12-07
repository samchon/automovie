import type { IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";
import { inverse as invertQuaternion } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3/subtract";

/*
 * A frame at rest re-expressed in its link's rest frame: base⁻¹ · frame,
 * unit scale.
 */
export function relativeRigidTransform(
  base: IAutoMovieTransform,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  const inverse: IAutoMovieQuaternion = invertQuaternion(
    base.rotation,
  );
  return {
    translation: rotateVector(
      inverse,
      subtract(frame.translation, base.translation),
    ),
    rotation: multiply(inverse, frame.rotation),
    scale: { x: 1, y: 1, z: 1 },
  };
}
