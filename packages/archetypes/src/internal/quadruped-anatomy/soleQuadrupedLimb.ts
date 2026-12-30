import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { soleRim } from "./soleRim";

/**
 * The lowest point of a limb's sole: the middle of the digit's flat end where
 * the digit stands upright, or the low side of its rim where it slopes.
 *
 * @param pastern The limb's last bone.
 * @param slope Forward component of the last link or its angle from straight down in degrees.
 */
export function soleQuadrupedLimb(
  pastern: AutoMovieArchetypeQuadrupedBody.LimbBone,
  slope: number,
): Pick<IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>, "align"> & { part: string } {
  return {
    part: pastern,
    align: {
      y: "max",
      z: { share: scaled<never>(0.5, sum<never>(1, soleRim(slope))) },
    },
  };
}
