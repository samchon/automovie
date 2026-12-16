import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/** Project the directed hip span onto the horizontal measurement plane. */
export function garmentLeftAxis(
  joints: IAutoMovieGarmentWearer["joints"],
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  const { leftUpperLeg: left, rightUpperLeg: right } = joints;
  if (!left && !right) return { success: true, value: { x: 1, y: 0, z: 0 } };
  if (left && right) {
    const x: number = left.x - right.x;
    const z: number = left.z - right.z;
    const scale: number = Math.max(Math.abs(x), Math.abs(z));
    if (scale > 0 && Number.isFinite(scale)) {
      const length: number = Math.hypot(x / scale, z / scale);
      return { success: true, value: { x: x / scale / length, y: 0, z: z / scale / length } };
    }
  }
  return refuseGeometry("measurement", "Cannot orient the waist from the supplied hip centres.", {
    path: "joints",
    value: { left, right },
    expected: "Two finite hip centres with distinct horizontal projections.",
    fix: "Supply both hip centres in the surface frame.",
  });
}
