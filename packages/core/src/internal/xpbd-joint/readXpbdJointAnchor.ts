import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";

/**
 * A body's world point of a frame position given in its body frame.
 */
export function readXpbdJointAnchor(
  body: AutoMovieCoreXpbdBody,
  position: IAutoMovieVector3,
): IAutoMovieVector3 {
  return addVector3(body.center, readXpbdJointAnchorArm(body, position));
}
