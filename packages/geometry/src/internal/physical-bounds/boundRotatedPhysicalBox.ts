import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { add as addVector3 } from "../vectors/vector3/add";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { ROTATED_PHYSICAL_BOX_AXIS_X } from "./ROTATED_PHYSICAL_BOX_AXIS_X";
import { ROTATED_PHYSICAL_BOX_AXIS_Y } from "./ROTATED_PHYSICAL_BOX_AXIS_Y";
import { ROTATED_PHYSICAL_BOX_AXIS_Z } from "./ROTATED_PHYSICAL_BOX_AXIS_Z";
import { boundTurnedBox } from "./boundTurnedBox";

/**
 * Bound an oriented box by projecting its local half-extents onto world axes.
 *
 * @param matrix Nine numbers to write in, which a reader of many poses keeps.
 */
export function boundRotatedPhysicalBox(
  center: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  half: IAutoMovieVector3,
  matrix: Float64Array = new Float64Array(9),
): IAutoMoviePhysicalShapeBounds.IResult {
  const hx: number = half.x;
  const hy: number = half.y;
  const hz: number = half.z;
  writeRotationMatrix(matrix, rotation.x, rotation.y, rotation.z, rotation.w);
  const bounds: IAutoMoviePhysicalShapeBounds.IResult = boundTurnedBox(
    matrix,
    center.x,
    center.y,
    center.z,
    hx,
    hy,
    hz,
  );
  const { max } = bounds;
  if (max.x < Infinity && max.y < Infinity && max.z < Infinity) return bounds;
  // A product of the matrix overflowed, so the axes are turned one by one.
  const x: IAutoMovieVector3 = rotateVectorQuaternion(
    rotation,
    ROTATED_PHYSICAL_BOX_AXIS_X,
  );
  const y: IAutoMovieVector3 = rotateVectorQuaternion(
    rotation,
    ROTATED_PHYSICAL_BOX_AXIS_Y,
  );
  const z: IAutoMovieVector3 = rotateVectorQuaternion(
    rotation,
    ROTATED_PHYSICAL_BOX_AXIS_Z,
  );
  const extent: IAutoMovieVector3 = {
    x: Math.abs(x.x) * hx + Math.abs(y.x) * hy + Math.abs(z.x) * hz,
    y: Math.abs(x.y) * hx + Math.abs(y.y) * hy + Math.abs(z.y) * hz,
    z: Math.abs(x.z) * hx + Math.abs(y.z) * hy + Math.abs(z.z) * hz,
  };
  return {
    min: subtractVector3(center, extent),
    max: addVector3(center, extent),
  };
}
