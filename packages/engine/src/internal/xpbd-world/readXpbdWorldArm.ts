import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/** Transform a body-frame offset from the centre into a world arm. */
export function readXpbdWorldArm(
  body: AutoMovieEngineXpbdBody,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVectorQuaternion(body.orientation, offset);
}
