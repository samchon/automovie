import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";

/**
 * Prepare a body-frame anchor's world arm from the body's centre, at the
 * body's present orientation.
 */
export function prepareXpbdJointAnchorArm(
  body: AutoMovieCoreXpbdBody,
  anchor: IAutoMovieVector3,
): () => IAutoMovieVector3 {
  return (): IAutoMovieVector3 =>
    readXpbdJointAnchorArm(body, anchor);
}
