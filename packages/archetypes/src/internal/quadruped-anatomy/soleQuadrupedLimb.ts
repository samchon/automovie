import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * The lowest point of a limb's sole: the middle of the digit's flat end where
 * the digit stands upright, or the low side of its rim where it slopes.
 *
 * @param pastern The limb's last bone.
 * @param slope Its standing direction, degrees from straight down toward the
 *   front.
 */
export function soleQuadrupedLimb(
  pastern: AutoMovieArchetypeQuadrupedBody.LimbBone,
  slope: number,
): Pick<IAutoMovieModelAnchor, "align"> & { part: string } {
  return {
    part: pastern,
    align: {
      y: "max",
      ...(slope === 0 ? {} : { z: slope > 0 ? "max" : "min" }),
    },
  };
}
