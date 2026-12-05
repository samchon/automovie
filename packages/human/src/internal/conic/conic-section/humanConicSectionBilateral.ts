import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/**
 * Builds a section symmetric about `v = 0`.
 *
 * The half has two median-line extremes and one side extreme.
 * Nested medians halve each arc `depth` times before reflection.
 */
export function humanConicSectionBilateral(
  depth: number,
): IAutoMovieHumanConicSection.ILayout {
  let anchors: IAutoMovieHumanConicSection.IAnchor[] = [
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
  ];
  for (let level: number = 1; level <= depth; ++level)
    anchors = anchors.flatMap(
      (
        anchor: IAutoMovieHumanConicSection.IAnchor,
        k: number,
      ): IAutoMovieHumanConicSection.IAnchor[] =>
        k < anchors.length - 1 ? [anchor, { kind: "m", level }] : [anchor],
    );
  return { mirror: true, anchors };
}
