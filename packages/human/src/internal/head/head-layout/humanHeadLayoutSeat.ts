import type { IAutoMovieHumanHeadInputs } from "@automovie/interface";

/**
 * World height of the adopted posterior C7 point, mm. NeckConstruction
 * closes its generating ring's mean from this named-point constraint.
 */
export function humanHeadLayoutSeat(inputs: IAutoMovieHumanHeadInputs): number {
  return inputs.neckBase.cervicaleHeight;
}
