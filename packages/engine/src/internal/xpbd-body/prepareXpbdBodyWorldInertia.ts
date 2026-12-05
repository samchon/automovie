import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdInertia } from "../../physics/AutoMovieEngineXpbdInertia";

/** Prepare the current principal inertia in world axes. */
export function prepareXpbdBodyWorldInertia(
  body: AutoMovieEngineXpbdBody,
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  const inertia: IAutoMovieVector3 = body.inertia;
  return AutoMovieEngineXpbdInertia.prepareApply(
    body.orientation,
    body.inertiaRotation,
    (local: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: local.x * inertia.x,
      y: local.y * inertia.y,
      z: local.z * inertia.z,
    }),
  );
}
