import type { IAutoMovieHumanConicSection } from "@automovie/interface";

export function lens(depth: number): IAutoMovieHumanConicSection.ILayout {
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
