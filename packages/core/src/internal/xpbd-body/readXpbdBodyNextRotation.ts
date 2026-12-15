import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Read the pending kinematic rotation or the current one. */
export function readXpbdBodyNextRotation(
  body: AutoMovieCoreXpbdBody,
): IAutoMovieQuaternion {
  return body.next ? { ...body.next.rotation } : body.rotation();
}
