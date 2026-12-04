import type { IAutoMovieHumanMouthArch } from "@automovie/interface";
import { AutoMovieHumanMouthPrior } from "../../../generation/AutoMovieHumanMouthPrior";

export function beta(
  a: IAutoMovieHumanMouthArch.IArch,
  lateral: number,
): number {
  const s: number = lateral / a.width;
  const q: number = Math.max(0, (0.5 + s) * (0.5 - s));
  return BETA * a.depth * q ** AutoMovieHumanMouthPrior.ARCH_POWER;
}

/*
 * Normalisation of the beta arch, so its front lies at its depth (Braun et
 * al. 1998).
 */
const BETA: number = 3.0314;
