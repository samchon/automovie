import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "./HUMAN_CONSTRUCTION_VIEW_METRES";

/**
 * A point from millimetres.
 *
 * @param p The point, mm.
 * @returns The point, metres.
 */
export function humanConstructionViewPoint(
  p: readonly number[],
): IAutoMovieVector3 {
  return {
    x: p[0]! * HUMAN_CONSTRUCTION_VIEW_METRES,
    y: p[1]! * HUMAN_CONSTRUCTION_VIEW_METRES,
    z: p[2]! * HUMAN_CONSTRUCTION_VIEW_METRES,
  };
}
