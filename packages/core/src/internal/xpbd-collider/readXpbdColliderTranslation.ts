import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";

/** Carry the shape's local origin through the body's current pose. */
export function readXpbdColliderTranslation(
  body: AutoMovieCoreXpbdBody,
  shape: IAutoMoviePhysicalShape,
): IAutoMovieVector3 {
  const local: IAutoMovieVector3 = shape.transform.position;
  if (local.x === 0 && local.y === 0 && local.z === 0)
    return body.translation();
  return addVector3(
    body.translation(),
    rotateVectorQuaternion(body.orientation, local),
  );
}
