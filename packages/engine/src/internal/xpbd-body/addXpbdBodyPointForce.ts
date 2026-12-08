import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyPointMoment } from "./readXpbdBodyPointMoment";

/** Apply a world force and its moment about the body's centre. */
export function addXpbdBodyPointForce(
  body: AutoMovieEngineXpbdBody,
  force: IAutoMovieVector3,
  point: IAutoMovieVector3,
): void {
  body.addForce(force);
  body.addTorque(readXpbdBodyPointMoment(point, body.center, force));
}
