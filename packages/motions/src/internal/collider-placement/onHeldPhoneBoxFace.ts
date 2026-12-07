import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HELD_PHONE_ROUNDING } from "./HELD_PHONE_ROUNDING";

export function onHeldPhoneBoxFace(
  box: IAutoMoviePhysicalShapeBox,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): boolean {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    box.transform.rotation,
  );
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(point, box.transform.position),
  );
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    normal,
  );
  const axes: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
  return (
    axes.every(
      (axis): boolean =>
        Math.abs(local[axis]) <= box.halfExtents[axis] + HELD_PHONE_ROUNDING,
    ) &&
    axes.some(
      (axis): boolean =>
        Math.abs(Math.abs(facing[axis]) - 1) <= HELD_PHONE_ROUNDING &&
        axes.every(
          (other): boolean =>
            other === axis || Math.abs(facing[other]) <= HELD_PHONE_ROUNDING,
        ) &&
        Math.abs(
          local[axis] - Math.sign(facing[axis]) * box.halfExtents[axis],
        ) <= HELD_PHONE_ROUNDING,
    )
  );
}
