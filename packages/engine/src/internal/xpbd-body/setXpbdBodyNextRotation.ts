import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Set the pending kinematic rotation and preserve its position. */
export function setXpbdBodyNextRotation(
  body: AutoMovieEngineXpbdBody,
  rotation: IAutoMovieQuaternion,
): void {
  body.next = {
    position: body.next?.position ?? body.translation(),
    rotation: { ...rotation },
  };
}
