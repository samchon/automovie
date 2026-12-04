import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read the velocity of a material point about the body's centre. */
export function readXpbdBodyPointVelocity(
  body: AutoMovieEngineXpbdBody,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    body.velocity,
    AutoMovieEngineVector3.cross(
      body.angularVelocity,
      AutoMovieEngineVector3.subtract(point, body.center),
    ),
  );
}
