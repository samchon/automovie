import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionBoundedShoulder } from "./humanConicSectionBoundedShoulder";
import { humanConicSectionLeastOf } from "./humanConicSectionLeastOf";

/**
 * Bounds a stored shoulder to `[EDGE, FAIR]` and the layout minimum.
 *
 * Pass the arc index to select its minimum when the layout uses per-arc bounds.
 */
export function humanConicSectionShoulder(
  value: number,
  layout: IAutoMovieHumanConicSection.ILayout,
  arc: number = 0,
): number {
  return humanConicSectionBoundedShoulder(
    value,
    humanConicSectionLeastOf(layout, arc) ?? 0,
  );
}
