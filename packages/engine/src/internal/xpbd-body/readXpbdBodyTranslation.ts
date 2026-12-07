import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/** Read the frame origin from the body's centre of mass. */
export function readXpbdBodyTranslation(
  body: AutoMovieEngineXpbdBody,
): IAutoMovieVector3 {
  return subtractVector3(
    body.center,
    rotateVectorQuaternion(
      body.orientation,
      body.centerOfMass,
    ),
  );
}
