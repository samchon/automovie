import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { humanConicSectionLimb } from "./humanConicSectionLimb";

/**
 * Adds an `[i, m, i]` groove after each selected limb anchor.
 *
 * Use each anchor index at most once. On `limb(1)`, anchors 0 and 4 admit
 * groove seeds. The groove median has a level one higher than its inflections.
 */
export function humanConicSectionInflected(
  depth: number,
  after: readonly number[],
): IAutoMovieHumanConicSection.ILayout {
  return {
    mirror: false,
    anchors: humanConicSectionLimb(depth).anchors.flatMap(
      (
        anchor: IAutoMovieHumanConicSection.IAnchor,
        k: number,
      ): IAutoMovieHumanConicSection.IAnchor[] =>
        after.includes(k)
          ? [
              anchor,
              { kind: "i", level: depth + 1 },
              { kind: "m", level: depth + 2 },
              { kind: "i", level: depth + 1 },
            ]
          : [anchor],
    ),
  };
}
