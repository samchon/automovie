import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read the frame origin from the body's centre of mass. */
export function readXpbdBodyTranslation(
  body: AutoMovieEngineXpbdBody,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    body.center,
    AutoMovieEngineQuaternion.rotateVector(
      body.orientation,
      body.centerOfMass,
    ),
  );
}
