import type { IAutoMovieVector3 } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IHullSection } from "./IHullSection";

/** A section's corners from the right rim round the bottom to the left rim. */
export function around(
  z: number,
  corners: IHullSection.Corners,
): IAutoMovieVector3[] {
  return [
    ...corners.map(([x, y]) => ({ x: sumArchetypeTerms([-1, x]), y, z })),
    ...[...corners].reverse().map(([x, y]) => ({ x, y, z })),
  ];
}
