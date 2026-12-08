import type { AutoMovieHumanSide } from "@automovie/interface";

import { prepareWalkFootSwing } from "../walk-foot-contacts/prepareWalkFootSwing";

/**
 * One step of the walk onto the working stance: the foot that swings, with its
 * prepared swing.
 */
export interface IStep {
  side: AutoMovieHumanSide;
  swing: ReturnType<typeof prepareWalkFootSwing>;
}
