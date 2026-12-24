import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

const invertQuaternion = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * A frame at rest re-expressed in its link's rest frame: base⁻¹ · frame,
 * unit scale.
 */
export function relativeRigidTransform(
  base: IAutoMovieTransform,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  const inverse: IAutoMovieQuaternion = invertQuaternion(base.rotation);
  return {
    translation: rotateVector(
      inverse,
      subtract(frame.translation, base.translation),
    ),
    rotation: multiply(inverse, frame.rotation),
    scale: { x: 1, y: 1, z: 1 },
  };
}
