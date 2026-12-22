import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGapTurn } from "./IGapTurn";

/**
 * How much of the turn for a gap a body has taken on, evenly along its way.
 *
 * It is whole in the gap and one turning before and behind it, and gone after
 * another one.
 *
 * @param place The middle between both soles.
 */
export function weighGapTurn({ centre, way, before, after, turning }: IGapTurn, place: IAutoMovieVector3): number {
  const off: IAutoMovieVector3 = V.horizontal(V.subtract(place, centre));
  const on: number = V.dot(off, way);
  const beyond: number = Math.max(0, -before - on, on - after);
  return Math3.clamp(2 - Math.hypot(beyond, V.length(V.addScaled(off, way, -on))) / turning, 0, 1);
}
