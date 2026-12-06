import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/**
 * A world witness as a body-frame offset from the centre.
 */
export function localDetectXpbdContacts(
  body: AutoMovieEngineXpbdBody,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVectorQuaternion(
    inverseQuaternion(body.orientation),
    subtractVector3(point, body.center),
  );
}
