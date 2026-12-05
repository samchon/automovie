import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Set the pending kinematic position and preserve its rotation. */
export function setXpbdBodyNextTranslation(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
): void {
  body.next = {
    position: { ...position },
    rotation: body.next?.rotation ?? body.rotation(),
  };
}
