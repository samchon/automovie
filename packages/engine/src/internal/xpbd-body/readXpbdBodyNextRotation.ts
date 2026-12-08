import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read the pending kinematic rotation or the current one. */
export function readXpbdBodyNextRotation(
  body: AutoMovieEngineXpbdBody,
): IAutoMovieQuaternion {
  return body.next ? { ...body.next.rotation } : body.rotation();
}
