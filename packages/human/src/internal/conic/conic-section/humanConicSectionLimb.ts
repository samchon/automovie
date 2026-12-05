import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/** The limb layout: four extremes, each quarter halved `depth` times by nested medians (4, 8 or 16 conics). */
export function humanConicSectionLimb(depth: number): IAutoMovieHumanConicSection.ILayout {
  let layout: IAutoMovieHumanConicSection.ILayout = {
    mirror: false,
    anchors: (["max", "max", "min", "min"] as const).map(
      (
        pick: "max" | "min",
        q: number,
      ): IAutoMovieHumanConicSection.IAnchor => ({
        kind: q % 2 === 0 ? "u" : "v",
        guide: true,
        pick,
      }),
    ),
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
