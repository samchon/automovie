import type { IAutoMovieHumanConicSection } from "@automovie/interface";

/** Unit of every field of a layout, in field order: each anchor's numbers, then one shoulder per arc. */
export function humanConicSectionUnits(
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieHumanConicSection.Unit[] {
  const out: IAutoMovieHumanConicSection.Unit[] = [];
  for (const anchor of layout.anchors) {
    if (anchor.kind === "m") out.push("share");
    else if (anchor.kind === "i") out.push("share", "angle");
    else if (anchor.kind === "f") out.push("share", "mm", "angle");
    else if (anchor.mid === true) out.push("mm");
    else out.push("mm", "mm");
  }
  const arcs: number = layout.mirror
    ? layout.anchors.length - 1
    : layout.anchors.length;
  for (let k: number = 0; k < arcs; ++k) out.push("share");
  return out;
}
