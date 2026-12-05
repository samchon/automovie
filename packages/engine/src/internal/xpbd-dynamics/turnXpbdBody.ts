import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { advanceXpbdOrientation } from "./advanceXpbdOrientation";

/** Turn a dynamic body by a small world rotation vector. */
export function turnXpbdBody(
  body: AutoMovieEngineXpbdBody,
  omega: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    omega,
    0.5 * sign,
  );
  const q: IAutoMovieQuaternion = body.orientation;
  body.orientation = advanceXpbdOrientation(q, w);
}
