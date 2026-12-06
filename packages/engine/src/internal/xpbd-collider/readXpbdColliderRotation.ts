import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";

/** Compose the shape's local rotation with the body's current rotation. */
export function readXpbdColliderRotation(
  body: AutoMovieEngineXpbdBody,
  shape: IAutoMoviePhysicalShape,
): IAutoMovieQuaternion {
  return multiplyQuaternion(
    body.orientation,
    shape.transform.rotation,
  );
}
