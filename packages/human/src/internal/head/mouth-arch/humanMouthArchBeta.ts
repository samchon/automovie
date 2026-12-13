import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieHumanMouthArch } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_ARCH_POWER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_ARCH_POWER";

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
  const s: number = lateral / a.width;
  const q: number = Math.max(0, (0.5 + s) * (0.5 - s));
  return (
    BETA *
    a.depth *
    AutoMovieEngineMath.pow(q, HUMAN_MOUTH_PRIOR_ARCH_POWER)
  );
}

/**
 * Normalisation of the beta arch, so its front lies at its depth (Braun et
 * al. 1998).
 */
const BETA: number = 3.0314;
