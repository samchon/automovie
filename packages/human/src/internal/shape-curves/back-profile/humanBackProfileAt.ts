import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { humanBackProfileOf } from "./humanBackProfileOf";

/**
 * The back's forward place at a height, relative to cervicale's.
 *
 * @param measures A person's resolved measures.
 * @param height Height above the floor, mm.
 * @returns Forward place, mm, negative behind cervicale.
 */
export function humanBackProfileAt(
  measures: IAutoMovieHumanBodyMeasures,
  height: number,
): number {
  return humanBackProfileOf(measures).at(height)[0];
}
