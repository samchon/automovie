import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/humanBodyAnatomyResolve";

/**
 * The person's stature, mm.
 */
export function humanBodyLawStatureOf(params: IAutoMovieHumanParameters): number {
  return humanBodyAnatomyResolve(params).stature;
}
