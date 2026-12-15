import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { readXpbdBodyPointMoment } from "./readXpbdBodyPointMoment";

/** Apply a world impulse and its moment to a dynamic body. */
export function applyXpbdBodyPointImpulse(
  body: AutoMovieCoreXpbdBody,
  impulse: IAutoMovieVector3,
  point: IAutoMovieVector3,
): void {
  if (!body.dynamic) return;
  body.velocity = addVector3(
    body.velocity,
    scaleVector3(impulse, body.inverseMass()),
  );
  body.angularVelocity = addVector3(
    body.angularVelocity,
    body.inverseInertia(readXpbdBodyPointMoment(point, body.center, impulse)),
  );
}
