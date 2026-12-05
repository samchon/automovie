import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Compose the shape's local rotation with the body's current rotation. */
export function readXpbdColliderRotation(
  body: AutoMovieEngineXpbdBody,
  shape: IAutoMoviePhysicalShape,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.multiply(
    body.orientation,
    shape.transform.rotation,
  );
}
