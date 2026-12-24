import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_MOUTH_PRIOR_ARCH_POWER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_ARCH_POWER";

/** Unscaled beta profile at lateral distance divided by arch width. */
export function humanMouthArchShape(s: number): number {
  const q: number = Math.max(0, (0.5 + s) * (0.5 - s));
  return AutoMovieGeometryMath.pow(q, HUMAN_MOUTH_PRIOR_ARCH_POWER);
}
