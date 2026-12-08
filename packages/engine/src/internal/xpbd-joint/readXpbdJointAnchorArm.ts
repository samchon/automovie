import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/** Read the arm from the body's centre of mass to the joint's world anchor. */
export function readXpbdJointAnchorArm(
  body: AutoMovieEngineXpbdBody,
  anchor: IAutoMovieVector3,
): IAutoMovieVector3 {
  return rotateVectorQuaternion(
    body.orientation,
    subtractVector3(anchor, body.centerOfMass),
  );
}
