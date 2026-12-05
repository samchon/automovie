import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read the arm from the body's centre of mass to the joint's world anchor. */
export function readXpbdJointAnchorArm(
  body: AutoMovieEngineXpbdBody,
  anchor: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    body.orientation,
    AutoMovieEngineVector3.subtract(anchor, body.centerOfMass),
  );
}
