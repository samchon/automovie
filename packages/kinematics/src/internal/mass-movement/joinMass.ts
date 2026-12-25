import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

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
      place: V.addScaled(sum.place, enter(one.centre), one.mass / mass),
      rate: V.addScaled(sum.rate, enter(one.velocity), one.mass / mass),
    }),
    { place: V.scale(place, kept), rate: V.scale(rate, kept) },
  );
}
