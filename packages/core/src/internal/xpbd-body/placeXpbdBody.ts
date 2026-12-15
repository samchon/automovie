import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";

/** Place the body origin while retaining the previous pose and velocity. */
export function placeXpbdBody(
  body: AutoMovieCoreXpbdBody,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): void {
  body.orientation = normalizeQuaternion(rotation);
  body.center = addVector3(
    position,
    rotateVectorQuaternion(body.orientation, body.centerOfMass),
  );
}
