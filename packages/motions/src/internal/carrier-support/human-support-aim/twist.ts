import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { TwistBone } from "./TwistBone";

/**
 * A trunk joint's axial range from the range-of-motion table.
 */
export function twist(
  bone: TwistBone,
  range: IAutoMovieAngleRange | null | undefined,
): IAutoMovieAngleRange {
  if (range === null || range === undefined)
    throw new Error(`The range-of-motion table gives the ${bone} no twist`);
  return range;
}
