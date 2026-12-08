import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read the pending kinematic position or the current frame origin. */
export function readXpbdBodyNextTranslation(
  body: AutoMovieEngineXpbdBody,
): IAutoMovieVector3 {
  return body.next ? { ...body.next.position } : body.translation();
}
