import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { advanceXpbdOrientation } from "./advanceXpbdOrientation";

/** Turn a dynamic body by a small world rotation vector. */
export function turnXpbdBody(
  body: AutoMovieCoreXpbdBody,
  omega: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  const s: number = 0.5 * sign;
  const q: IAutoMovieQuaternion = body.orientation;
  body.orientation = advanceXpbdOrientation(q, {
    x: omega.x * s,
    y: omega.y * s,
    z: omega.z * s,
  });
}
