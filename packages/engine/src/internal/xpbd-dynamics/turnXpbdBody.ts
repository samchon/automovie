import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { advanceXpbdOrientation } from "./advanceXpbdOrientation";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

/** Turn a dynamic body by a small world rotation vector. */
export function turnXpbdBody(
  body: AutoMovieEngineXpbdBody,
  omega: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  const w: IAutoMovieVector3 = scaleVector3(
    omega,
    0.5 * sign,
  );
  const q: IAutoMovieQuaternion = body.orientation;
  body.orientation = advanceXpbdOrientation(q, w);
}
