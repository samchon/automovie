import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdInertia } from "../../physics/AutoMovieEngineXpbdInertia";

/** Apply the substep's inverse inertia if the body is dynamic. */
export function readXpbdBodyFrozenInverseInertia(
  body: AutoMovieEngineXpbdBody,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (!body.dynamic) return { x: 0, y: 0, z: 0 };
  return AutoMovieEngineXpbdInertia.multiply(body.frozen, v);
}
