import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { IRigFollowBounds } from "./IRigFollowBounds";
import { boundTerm } from "./boundTerm";

/**
 * Bound the value of a sum while each of its coordinates lies between two values.
 *
 * It is exact where each coordinate counts once and never too narrow elsewhere.
 */
export function boundSum(
  sum: IAutoMovieResolvedRig.ISum,
  room: (coordinate: number) => IAutoMovieRigRange,
): IAutoMovieRigRange {
  let least: number = 0;
  let most: number = 0;
  const factors: Float64Array = sum.factors;
  for (let slot: number = 0; slot < factors.length; ++slot) {
    const factor: number = factors[slot]!;
    // A term without a share counts for nothing, also where its coordinate has no end.
    if (factor === 0) continue;
    const term: IRigFollowBounds = boundTerm(sum, slot, room);
    least += factor * (factor > 0 ? term.least : term.most);
    most += factor * (factor > 0 ? term.most : term.least);
  }
  return { least, most };
}
