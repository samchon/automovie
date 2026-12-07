import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdJointAnchorArm } from "./readXpbdJointAnchorArm";

/**
 * Prepare a body-frame anchor's world arm from the body's centre, at the
 * body's present orientation.
 */
export function prepareXpbdJointAnchorArm(
  body: AutoMovieEngineXpbdBody,
  anchor: IAutoMovieVector3,
): () => IAutoMovieVector3 {
  return (): IAutoMovieVector3 =>
    readXpbdJointAnchorArm(body, anchor);
}
