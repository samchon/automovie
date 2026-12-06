import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";

/** Read a body's generalized inverse mass along a constraint direction. */
export function readXpbdConstraintWeight(
  body: AutoMovieEngineXpbdBody | null,
  n: IAutoMovieVector3,
  arm?: IAutoMovieVector3,
): number {
  if (body === null || !body.dynamic) return 0;
  if (arm === undefined)
    return dotVector3(n, body.frozenInverseInertia(n));
  const rn: IAutoMovieVector3 = crossVector3(arm, n);
  return (
    body.inverseMass() +
    dotVector3(rn, body.frozenInverseInertia(rn))
  );
}
