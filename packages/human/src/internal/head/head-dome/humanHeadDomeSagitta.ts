import type { IAutoMovieHumanHeadDome } from "@automovie/interface";

import { humanHeadDomeHostRadius } from "../head-dome-host/humanHeadDomeHostRadius";

/**
 * The depth a curved host falls away by under the footprint's longest half
 * extent: `e^2 / (2 R)`.
 *
 * @param dome The dome.
 * @returns Depth, mm.
 */
export function humanHeadDomeSagitta(
  dome: IAutoMovieHumanHeadDome.IDome,
): number {
  const e: number = Math.max(...dome.extents);
  const R: number =
    typeof dome.host === "object"
      ? humanHeadDomeHostRadius(dome.host)
      : (dome.host ?? e);
  return R > 0 ? (e * e) / (2 * R) : 0;
}
