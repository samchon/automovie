import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import type { IGarmentStrain } from "./IGarmentStrain";
import { visitGarmentStrain } from "./visitGarmentStrain";

/**
 * Keep the worst face for each limit: the largest principal stretch σ₁,
 * the smallest σ₂ = J/σ₁ and the largest absolute angular shear. Faces
 * keep their first witness in face order.
 *
 * @returns Null for a missing grain or a collapsed flat or placed face.
 */
export function measureGarmentStrain(
  topology: IAutoMovieGarmentTopology,
  pattern: IAutoMovieGarmentPattern,
  positions: ArrayLike<number>,
): IGarmentStrain | null {
  const principal = { face: -1, value: 0 };
  const minimum = { face: -1, value: Infinity };
  const shear = { face: 0, value: 0 };
  const valid: boolean = visitGarmentStrain(
    topology,
    pattern,
    positions,
    (face: number, largest: number, area: number, angle: number): void => {
      if (largest > principal.value)
        Object.assign(principal, { face, value: largest });
      if (area / largest < minimum.value)
        Object.assign(minimum, { face, value: area / largest });
      if (Math.abs(angle) > shear.value)
        Object.assign(shear, { face, value: Math.abs(angle) });
    },
  );
  return valid && principal.face >= 0 ? { principal, minimum, shear } : null;
}
