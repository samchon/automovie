import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyPointMoment } from "./readXpbdBodyPointMoment";

/** Apply a world impulse and its moment to a dynamic body. */
export function applyXpbdBodyPointImpulse(
  body: AutoMovieEngineXpbdBody,
  impulse: IAutoMovieVector3,
  point: IAutoMovieVector3,
): void {
  if (!body.dynamic) return;
  body.velocity = AutoMovieEngineVector3.add(
    body.velocity,
    AutoMovieEngineVector3.scale(impulse, body.inverseMass()),
  );
  body.angularVelocity = AutoMovieEngineVector3.add(
    body.angularVelocity,
    body.inverseInertia(readXpbdBodyPointMoment(point, body.center, impulse)),
  );
}
