import type { IAutoMovieArcLengthJet } from "@automovie/interface";

import { humanSeamArc } from "./humanSeamArc";

/**
 * The jet an owner publishes for a curve point (J1): its point, unit
 * tangent and curvature vector, free of the owner's parameter.
 *
 * @param point Point, mm.
 * @param d1 First derivative in the owner's parameter.
 * @param d2 Second derivative in the owner's parameter.
 */
export function humanSeamPublish(
  point: readonly number[],
  d1: readonly number[],
  d2: readonly number[],
): IAutoMovieArcLengthJet {
  const [tangent, curvature] = humanSeamArc(d1, d2);
  return { point: [...point], tangent, curvature };
}
