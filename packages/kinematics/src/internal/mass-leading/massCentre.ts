import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { IMassState } from "./IMassState";

/** Sum first moments in request order, including the zero-total-mass case. */
export function massCentre(
  bodies: readonly Pick<IMassState, "mass" | "centre">[],
): Pick<IMassState, "mass" | "centre"> {
  let mass = 0;
  let moment = { x: 0, y: 0, z: 0 };
  for (const one of bodies) {
    mass += one.mass;
    moment = AutoMovieGeometryVector3.addScaled(moment, one.centre, one.mass);
  }
  return { mass, centre: AutoMovieGeometryVector3.scale(moment, mass > 0 ? 1 / mass : 0) };
}
