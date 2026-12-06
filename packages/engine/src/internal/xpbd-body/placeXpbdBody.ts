import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/** Place the body origin while retaining the previous pose and velocity. */
export function placeXpbdBody(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): void {
  body.orientation = normalizeQuaternion(rotation);
  body.center = addVector3(
    position,
    rotateVectorQuaternion(body.orientation, body.centerOfMass),
  );
}
