import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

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
      body.angularVelocity = AutoMovieEngineVector3.add(
        body.angularVelocity,
        AutoMovieEngineVector3.scale(body.frozenInverseInertia(p), sign),
      );
}
