import type { IAutoMovieModelShapeLoft } from "@automovie/interface";

import { roundSegments } from "./roundSegments";

/** Corners of every section of a loft: what one of them states, else what the widest round one needs. */
export function loftCorners(
  sections: readonly IAutoMovieModelShapeLoft.Section[],
): number {
  let needed: number = 0;
  for (const section of sections) {
    if (!("radius" in section)) return section.length;
    const { radius, segments, arc } = section;
    const degrees: number = arc ? arc.to - arc.from : 360;
    const open: number = Number(degrees !== 360);
    if (segments !== undefined) return segments + open;
    needed = Math.max(needed, open + roundSegments(typeof radius === "number" ? radius : Math.max(radius.x, radius.z), degrees,
      { from: arc?.from ?? 0 }));
  }
  return needed;
}
