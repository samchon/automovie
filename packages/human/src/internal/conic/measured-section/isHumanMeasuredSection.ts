import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/**
 * Four cardinal contacts, optionally subdivided by nested medians.
 *
 * In a convex parent triangle P,C,Q the two child controls at median
 * share f are P + f(C-P) and Q + f(C-Q). Their midpoint is the median.
 * Each moves outward for every supporting normal of that parent sector.
 * Later splits are convex combinations, preserving the ordering. Inflection
 * and free feature anchors need a separate hull treatment.
 */
export function isHumanMeasuredSection(
  layout: IAutoMovieHumanConicSection.ILayout,
): boolean {
  let count: number = 0;
  for (const anchor of layout.anchors) {
    if (anchor.kind === "m") continue;
    if (anchor.kind !== (count % 2 === 0 ? "u" : "v")) return false;
    ++count;
  }
  if (!layout.mirror) return count === 4;
  const first: IAutoMovieHumanConicSection.IAnchor = layout.anchors[0]!;
  const last: IAutoMovieHumanConicSection.IAnchor = layout.anchors[layout.anchors.length -
    1]!;
  return count === 3 && first.kind === "u" && last.kind === "u" &&
    first.mid === true && last.mid === true;
}
