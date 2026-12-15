import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { prepareXpbdInertiaApply } from "../xpbd-dynamics/prepareXpbdInertiaApply";

/** Prepare the current inverse principal inertia in world axes. */
export function prepareXpbdBodyInverseInertia(
  body: AutoMovieCoreXpbdBody,
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  if (!body.dynamic) return () => ({ x: 0, y: 0, z: 0 });
  const inertia: IAutoMovieVector3 = body.inertia;
  return prepareXpbdInertiaApply(
    body.orientation,
    body.inertiaRotation,
    (local: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: inertia.x > 0 ? local.x / inertia.x : 0,
      y: inertia.y > 0 ? local.y / inertia.y : 0,
      z: inertia.z > 0 ? local.z / inertia.z : 0,
    }),
  );
}
