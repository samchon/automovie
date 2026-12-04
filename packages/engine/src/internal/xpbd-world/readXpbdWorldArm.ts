import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Transform a body-frame offset from the centre into a world arm. */
export function readXpbdWorldArm(
  body: AutoMovieEngineXpbdBody,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(body.orientation, offset);
}
