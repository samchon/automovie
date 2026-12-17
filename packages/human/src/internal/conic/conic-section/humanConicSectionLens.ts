import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionNest } from "./humanConicSectionNest";

/**
 * Builds a thin section with its length along `v`.
 *
 * Face extremes lie on `v = 0`. End extremes are free.
 * Nested medians halve each quarter `depth` times.
 */
export function humanConicSectionLens(
  depth: number,
): IAutoMovieHumanConicSection.ILayout {
  return {
    mirror: false,
    anchors: humanConicSectionNest(
      [
        {
          kind: "u",
          mid: true,
          guide: true,
          window: [-Math.PI / 2, Math.PI / 2],
        },
        { kind: "v", guide: true, pick: "max" },
        {
          kind: "u",
          mid: true,
          guide: true,
          window: [Math.PI / 2, (3 * Math.PI) / 2],
        },
        { kind: "v", guide: true, pick: "min" },
      ],
      depth,
      true,
    ),
  };
}
