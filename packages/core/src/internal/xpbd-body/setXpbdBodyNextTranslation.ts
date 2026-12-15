import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Set the pending kinematic position and preserve its rotation. */
export function setXpbdBodyNextTranslation(
  body: AutoMovieCoreXpbdBody,
  position: IAutoMovieVector3,
): void {
  body.next = {
    position: { ...position },
    rotation: body.next?.rotation ?? body.rotation(),
  };
}
