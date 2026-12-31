import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassState } from "./IMassState";
import { massCentre } from "./massCentre";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Join the momenta about the common centre in the requested body order. */
export function joinActions(own: readonly IMassState[]): IMassState {
  const { mass, centre } = massCentre(own);
  const velocity: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    own.reduce((sum, one) => AutoMovieGeometryVector3.addScaled(sum, one.velocity, one.mass), ZERO),
    mass > 0 ? 1 / mass : 0,
  );
  return {
    mass,
    centre,
    velocity,
    turning: own.reduce(
      (sum, one) => AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.add(sum, one.turning),
        AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(one.centre, centre), AutoMovieGeometryVector3.subtract(one.velocity, velocity)), one.mass),
      ),
      ZERO,
    ),
  };
}
