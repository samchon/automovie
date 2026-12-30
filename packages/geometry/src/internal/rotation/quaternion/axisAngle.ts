import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readAxisAngleScalars } from "../readAxisAngleScalars";
import { create } from "./create";

/**
 * Build a right-handed axis-angle rotation quaternion directly without
 * allocating a per-axis closure. Bitwise identical to `prepareAxisAngle(axis)(angleDeg)`.
 */
export function axisAngle(
  axis: IAutoMovieVector3,
  angleDeg: number,
): IAutoMovieQuaternion {
  return readAxisAngleScalars(axis.x, axis.y, axis.z, angleDeg, create);
}
