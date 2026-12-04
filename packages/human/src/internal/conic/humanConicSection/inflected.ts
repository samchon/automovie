import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { limb } from "./limb";

export function inflected(
  depth: number,
  after: readonly number[],
): IAutoMovieHumanConicSection.ILayout {
  return {
    mirror: false,
    anchors: limb(depth).anchors.flatMap(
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
