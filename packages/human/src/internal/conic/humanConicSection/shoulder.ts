import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { leastOf } from "./leastOf";
import { boundedShoulder } from "./boundedShoulder";

export function shoulder(
  value: number,
  layout: IAutoMovieHumanConicSection.ILayout,
  arc: number = 0,
): number {
  return boundedShoulder(value, leastOf(layout, arc) ?? 0);
}
