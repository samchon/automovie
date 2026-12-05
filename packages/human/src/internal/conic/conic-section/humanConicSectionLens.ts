import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/**
 * Builds a thin section with its length along `v`.
 *
 * Face extremes lie on `v = 0`. End extremes are free.
 * Nested medians halve each quarter `depth` times.
 */
export function humanConicSectionLens(depth: number): IAutoMovieHumanConicSection.ILayout {
  let layout: IAutoMovieHumanConicSection.ILayout = {
    mirror: false,
    anchors: [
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
  };
  for (let level: number = 1; level <= depth; ++level)
    layout = {
      mirror: false,
      anchors: layout.anchors.flatMap(
        (
          anchor: IAutoMovieHumanConicSection.IAnchor,
        ): IAutoMovieHumanConicSection.IAnchor[] => [
          anchor,
          { kind: "m", level },
        ],
      ),
    };
  return layout;
}
