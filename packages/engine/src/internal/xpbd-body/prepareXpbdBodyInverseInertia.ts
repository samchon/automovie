import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdInertia } from "../../physics/AutoMovieEngineXpbdInertia";

/** Prepare the current inverse principal inertia in world axes. */
export function prepareXpbdBodyInverseInertia(
  body: AutoMovieEngineXpbdBody,
): (v: IAutoMovieVector3) => IAutoMovieVector3 {
  if (!body.dynamic) return () => ({ x: 0, y: 0, z: 0 });
  const inertia: IAutoMovieVector3 = body.inertia;
  return AutoMovieEngineXpbdInertia.prepareApply(
    body.orientation,
    body.inertiaRotation,
    (local: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: inertia.x > 0 ? local.x / inertia.x : 0,
      y: inertia.y > 0 ? local.y / inertia.y : 0,
      z: inertia.z > 0 ? local.z / inertia.z : 0,
    }),
  );
}
