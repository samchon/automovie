import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { multiplyXpbdInertiaMatrix } from "../xpbd-dynamics/multiplyXpbdInertiaMatrix";

/** Apply the substep's inverse inertia if the body is dynamic. */
export function readXpbdBodyFrozenInverseInertia(
  body: AutoMovieCoreXpbdBody,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (!body.dynamic) return { x: 0, y: 0, z: 0 };
  return multiplyXpbdInertiaMatrix(body.frozen, v);
}
