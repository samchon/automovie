import type { IAutoMovieSoundPropagationProfile } from "@automovie/interface";

import { distanceGain } from "./distanceGain";

/**
 * Level of a sound at a distance by a declared law.
 *
 * Supports `"inverse-distance-v1"` ({@link distanceGain}) and
 * `"softened-inverse-square-v1"`, the bounded quadratic attenuation law
 * `1 / (1 + coefficient * metres^2)` (unit constant term `k_c = 1`, zero linear
 * term, caller-declared quadratic coefficient `k_q = coefficient` in `m^-2`,
 * bounded in `(0, 1]` for all finite `metres >= 0`).
 *
 * @reference [OpenGL 2.1 Specification, section 2.14.1](https://registry.khronos.org/OpenGL/specs/gl/glspec21.pdf):
 *   regularized quadratic distance attenuation `1 / (1 + k_q * d^2)`
 * @param reference The distance in metres at which the source has its own level,
 *   which has priority over that of the law.
 */
export function levelAtDistance(
  law: IAutoMovieSoundPropagationProfile["distanceGain"],
  metres: number,
  reference?: number,
): number {
  return law.kind === "inverse-distance-v1"
    ? distanceGain(metres, reference ?? law.referenceMeters)
    : 1 / (1 + law.coefficient * metres * metres);
}
