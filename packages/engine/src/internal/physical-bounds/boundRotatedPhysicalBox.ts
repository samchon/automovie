import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { ROTATED_PHYSICAL_BOX_AXIS_X } from "./ROTATED_PHYSICAL_BOX_AXIS_X";
import { ROTATED_PHYSICAL_BOX_AXIS_Y } from "./ROTATED_PHYSICAL_BOX_AXIS_Y";
import { ROTATED_PHYSICAL_BOX_AXIS_Z } from "./ROTATED_PHYSICAL_BOX_AXIS_Z";

/** Bound an oriented box by projecting its local half-extents onto world axes. */
export function boundRotatedPhysicalBox(
  center: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  half: IAutoMovieVector3,
): IAutoMoviePhysicalShapeBounds.IResult {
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
    x: Math.abs(x.x) * half.x + Math.abs(y.x) * half.y + Math.abs(z.x) * half.z,
    y: Math.abs(x.y) * half.x + Math.abs(y.y) * half.y + Math.abs(z.y) * half.z,
    z: Math.abs(x.z) * half.x + Math.abs(y.z) * half.y + Math.abs(z.z) * half.z,
  };
  return {
    min: subtractVector3(center, extent),
    max: addVector3(center, extent),
  };
}
