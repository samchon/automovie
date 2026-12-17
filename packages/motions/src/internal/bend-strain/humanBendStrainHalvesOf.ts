import type { IAutoMovieJointConstraint } from "@automovie/interface";

import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";
import { humanBendStrainHalf } from "./humanBendStrainHalf";

/**
 * The shoulder's half ranges the strain divides by.
 *
 * @param range The upper arm's range of motion, or null.
 *
 * @returns Each axis's half width, degrees, or null.
 */
export function humanBendStrainHalvesOf(
  range: IAutoMovieJointConstraint | null,
): IHumanBendStrainHalves {
  return [
    humanBendStrainHalf(range?.flexion ?? null),
    humanBendStrainHalf(range?.abduction ?? null),
    humanBendStrainHalf(range?.twist ?? null),
  ];
}
