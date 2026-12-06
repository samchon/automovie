import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";
import { add as addVector3 } from "../vectors/vector3/add";

/**
 * A body's world point of a frame position given in its body frame.
 */
export function readXpbdJointAnchor(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
): IAutoMovieVector3 {
  return addVector3(
    body.center,
    readXpbdJointAnchorArm(body, position),
  );
}
