import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

/** Apply an angular velocity impulse with opposite gains to the two bodies. */
export function applyXpbdAngularVelocityPair(
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  p: IAutoMovieVector3,
): void {
  for (const [body, sign] of [
    [first, 1],
    [second, -1],
  ] as const)
    if (body !== null && body.dynamic)
      body.angularVelocity = addVector3(
        body.angularVelocity,
        scaleVector3(body.frozenInverseInertia(p), sign),
      );
}
