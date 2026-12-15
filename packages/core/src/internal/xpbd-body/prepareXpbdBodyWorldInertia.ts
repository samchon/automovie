import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { prepareXpbdInertiaApply } from "../xpbd-dynamics/prepareXpbdInertiaApply";

/** Prepare the current principal inertia in world axes. */
export function prepareXpbdBodyWorldInertia(
  body: AutoMovieCoreXpbdBody,
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  const inertia: IAutoMovieVector3 = body.inertia;
  return prepareXpbdInertiaApply(
    body.orientation,
    body.inertiaRotation,
    (local: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: local.x * inertia.x,
      y: local.y * inertia.y,
      z: local.z * inertia.z,
    }),
  );
}
