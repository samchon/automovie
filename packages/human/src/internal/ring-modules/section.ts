import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISection } from "./ISection";

/*
 * A section that keeps its girth circle's area pi r² when its lateral half
 * width becomes `breadth`: depth = r²/breadth.
 */
export function section(
  centre: IAutoMovieVector3,
  radius: number,
  breadth: number,
): ISection {
  return { centre, depth: (radius * radius) / breadth, breadth };
}
