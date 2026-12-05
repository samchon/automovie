import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";

/**
 * A body's world point of a frame position given in its body frame.
 */
export function readXpbdJointAnchor(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    body.center,
    readXpbdJointAnchorArm(body, position),
  );
}
