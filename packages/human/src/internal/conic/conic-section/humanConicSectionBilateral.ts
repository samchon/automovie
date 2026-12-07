import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionNest } from "./humanConicSectionNest";

/**
 * Builds a section symmetric about `v = 0`.
 *
 * The half has two median-line extremes and one side extreme.
 * Nested medians halve each arc `depth` times before reflection.
 */
export function humanConicSectionBilateral(
  depth: number,
): IAutoMovieHumanConicSection.ILayout {
  return {
    mirror: true,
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
      ],
      depth,
      false,
    ),
  };
}
