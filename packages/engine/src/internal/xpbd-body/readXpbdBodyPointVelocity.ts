import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/** Read the velocity of a material point about the body's centre. */
export function readXpbdBodyPointVelocity(
  body: AutoMovieEngineXpbdBody,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return addVector3(
    body.velocity,
    crossVector3(
      body.angularVelocity,
      subtractVector3(point, body.center),
    ),
  );
}
