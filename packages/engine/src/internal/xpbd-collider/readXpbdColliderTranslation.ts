import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Carry the shape's local origin through the body's current pose. */
export function readXpbdColliderTranslation(
  body: AutoMovieEngineXpbdBody,
  shape: IAutoMoviePhysicalShape,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    body.translation(),
    AutoMovieEngineQuaternion.rotateVector(
      body.orientation,
      shape.transform.position,
    ),
  );
}
