import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/**
 * Halve every arc of a ring of anchors `depth` times by nested medians, each level's median one deeper than the last: a closed ring
 * halves its closing arc too, an open half (`closed` false) adds no arc past its last anchor.
 */
export function humanConicSectionNest(
  anchors: readonly IAutoMovieHumanConicSection.IAnchor[],
  depth: number,
  closed: boolean,
): IAutoMovieHumanConicSection.IAnchor[] {
  let out: IAutoMovieHumanConicSection.IAnchor[] = [...anchors];
  for (let level: number = 1; level <= depth; ++level) {
    const last: number = out.length - 1;
    out = out.flatMap(
      (
        anchor: IAutoMovieHumanConicSection.IAnchor,
        k: number,
      ): IAutoMovieHumanConicSection.IAnchor[] =>
        closed || k < last ? [anchor, { kind: "m", level }] : [anchor],
    );
  }
  return out;
}
