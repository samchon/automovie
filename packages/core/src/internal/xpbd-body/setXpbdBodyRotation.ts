import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Turn the body about its frame origin without adding angular velocity. */
export function setXpbdBodyRotation(
  body: AutoMovieCoreXpbdBody,
  rotation: IAutoMovieQuaternion,
): void {
  body.place(body.translation(), rotation);
  body.previousCenter = { ...body.center };
  body.previousOrientation = { ...body.orientation };
}
