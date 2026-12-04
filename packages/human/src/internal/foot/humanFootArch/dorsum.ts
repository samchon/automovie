import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { ARCH_HEIGHT_INDEX } from "./ARCH_HEIGHT_INDEX";

export function dorsum(measures: IAutoMovieHumanBodyMeasures): number {
  return ARCH_HEIGHT_INDEX * measures.ballOfFootLength;
}
