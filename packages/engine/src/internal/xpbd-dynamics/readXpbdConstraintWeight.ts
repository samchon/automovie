import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read a body's generalized inverse mass along a constraint direction. */
export function readXpbdConstraintWeight(
  body: AutoMovieEngineXpbdBody | null,
  n: IAutoMovieVector3,
  arm?: IAutoMovieVector3,
): number {
  if (body === null || !body.dynamic) return 0;
  if (arm === undefined)
    return AutoMovieEngineVector3.dot(n, body.frozenInverseInertia(n));
  const rn: IAutoMovieVector3 = AutoMovieEngineVector3.cross(arm, n);
  return (
    body.inverseMass() +
    AutoMovieEngineVector3.dot(rn, body.frozenInverseInertia(rn))
  );
}
