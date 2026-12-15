import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Read the pending kinematic position or the current frame origin. */
export function readXpbdBodyNextTranslation(
  body: AutoMovieCoreXpbdBody,
): IAutoMovieVector3 {
  return body.next ? { ...body.next.position } : body.translation();
}
