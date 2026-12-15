import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { readXpbdBodyPointMoment } from "./readXpbdBodyPointMoment";

/** Apply a world force and its moment about the body's centre. */
export function addXpbdBodyPointForce(
  body: AutoMovieCoreXpbdBody,
  force: IAutoMovieVector3,
  point: IAutoMovieVector3,
): void {
  body.addForce(force);
  body.addTorque(readXpbdBodyPointMoment(point, body.center, force));
}
