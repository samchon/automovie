import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";

/** Compose the shape's local rotation with the body's current rotation. */
export function readXpbdColliderRotation(
  body: AutoMovieCoreXpbdBody,
  shape: IAutoMoviePhysicalShape,
): IAutoMovieQuaternion {
  const local: IAutoMovieQuaternion = shape.transform.rotation;
  if (local.x === 0 && local.y === 0 && local.z === 0 && local.w === 1) {
    const o: IAutoMovieQuaternion = body.orientation;
    return { x: o.x, y: o.y, z: o.z, w: o.w };
  }
  return multiplyQuaternion(body.orientation, local);
}
