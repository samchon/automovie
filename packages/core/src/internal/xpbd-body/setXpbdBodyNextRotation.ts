import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Set the pending kinematic rotation and preserve its position. */
export function setXpbdBodyNextRotation(
  body: AutoMovieCoreXpbdBody,
  rotation: IAutoMovieQuaternion,
): void {
  body.next = {
    position: body.next?.position ?? body.translation(),
    rotation: { ...rotation },
  };
}
