import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Place the body origin while retaining the previous pose and velocity. */
export function placeXpbdBody(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): void {
  body.orientation = AutoMovieEngineQuaternion.normalize(rotation);
  body.center = AutoMovieEngineVector3.add(
    position,
    AutoMovieEngineQuaternion.rotateVector(body.orientation, body.centerOfMass),
  );
}
