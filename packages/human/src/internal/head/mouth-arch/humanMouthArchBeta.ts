import type { IAutoMovieHumanMouthArch } from "@automovie/interface";

import { HUMAN_MOUTH_ARCH_BETA } from "./HUMAN_MOUTH_ARCH_BETA";
import { humanMouthArchShape } from "./humanMouthArchShape";

/**
 * Depth of the beta arch in plan at a lateral place, mm.
 *
 * @param a The arch.
 * @param lateral Lateral place from the midline, mm.
 */
export function humanMouthArchBeta(
  a: IAutoMovieHumanMouthArch.IArch,
  lateral: number,
): number {
  return HUMAN_MOUTH_ARCH_BETA *
    a.depth *
    humanMouthArchShape(lateral / a.width);
}
