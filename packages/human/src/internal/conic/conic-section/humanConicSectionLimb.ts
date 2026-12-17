import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionNest } from "./humanConicSectionNest";

/** The limb layout: four extremes, each quarter halved `depth` times by nested medians (4, 8 or 16 conics). */
export function humanConicSectionLimb(
  depth: number,
): IAutoMovieHumanConicSection.ILayout {
  return {
    mirror: false,
    anchors: humanConicSectionNest(
      (["max", "max", "min", "min"] as const).map(
        (
          pick: "max" | "min",
          q: number,
        ): IAutoMovieHumanConicSection.IAnchor => ({
          kind: q % 2 === 0 ? "u" : "v",
          guide: true,
          pick,
        }),
      ),
      depth,
      true,
    ),
  };
}
