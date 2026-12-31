import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { ILevelFrame } from "./ILevelFrame";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";

/**
 * Give the common centre and its speed behind what joins and leaves at the begin of a stretch.
 *
 * The momentum of all is kept, as it is in the air.
 */
export function joinMass(
  { joins, source: { mass } }: Pick<IMassStretch, "joins" | "source">,
  { place, rate }: IMassPoint,
  { enter }: ILevelFrame,
): IMassPoint {
  const kept: number = 1 - joins.reduce((sum, one) => sum + one.mass, 0) / mass;
  return joins.reduce<IMassPoint>(
    (sum, one) => ({
      place: AutoMovieGeometryVector3.addScaled(sum.place, enter(one.centre), one.mass / mass),
      rate: AutoMovieGeometryVector3.addScaled(sum.rate, enter(one.velocity), one.mass / mass),
    }),
    { place: AutoMovieGeometryVector3.scale(place, kept), rate: AutoMovieGeometryVector3.scale(rate, kept) },
  );
}
