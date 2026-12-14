import type {
  IAutoMovieOpeningArc,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { OPENING_BULGE_EPSILON } from "./OPENING_BULGE_EPSILON";

export function openingArc(
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
  bulge: number,
): IAutoMovieOpeningArc | null {
  if (Math.abs(bulge) <= OPENING_BULGE_EPSILON) return null;
  const dx: number = to.x - from.x;
  const dy: number = to.y - from.y;
  const chord: number = Math.hypot(dx, dy);
  if (chord <= OPENING_BULGE_EPSILON) return null;
  const offset: number = (chord * (1 - bulge * bulge)) / (4 * bulge);
  const center: IAutoMoviePlanarPoint = {
    x: (from.x + to.x) / 2 + (offset * dy) / chord,
    y: (from.y + to.y) / 2 - (offset * dx) / chord,
  };
  return {
    center,
    radius: Math.hypot(chord / 2, offset),
    start: Math.atan2(from.y - center.y, from.x - center.x),
    sweep: -4 * Math.atan(bulge),
  };
}
