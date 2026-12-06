import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { boundRotatedPhysicalBox } from "../physical-bounds/boundRotatedPhysicalBox";
import { add as addVector3 } from "../vectors/vector3/add";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/** Bound the collider's local box at its current shape frame. */
export function readXpbdColliderBounds(
  rotation: IAutoMovieQuaternion,
  translation: IAutoMovieVector3,
  box: AutoMovieEngineXpbdCollider.IBox,
): IAutoMoviePhysicalShapeBounds.IResult {
  const centre: IAutoMovieVector3 = addVector3(
    translation,
    rotateVectorQuaternion(rotation, box.centre),
  );
  return boundRotatedPhysicalBox(centre, rotation, box.half);
}
