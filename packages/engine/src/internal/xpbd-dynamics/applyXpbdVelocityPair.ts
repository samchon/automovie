import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Apply a velocity impulse with opposite gains to the two bodies. */
export function applyXpbdVelocityPair(
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  p: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  push(first, p, armA, 1);
  if (second !== null) push(second, p, armB, -1);
}

function push(
  body: AutoMovieEngineXpbdBody,
  p: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  body.velocity = AutoMovieEngineVector3.add(
    body.velocity,
    AutoMovieEngineVector3.scale(p, sign * body.inverseMass()),
  );
  body.angularVelocity = AutoMovieEngineVector3.add(
    body.angularVelocity,
    AutoMovieEngineVector3.scale(
      body.frozenInverseInertia(AutoMovieEngineVector3.cross(arm, p)),
      sign,
    ),
  );
}
