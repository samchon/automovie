import type { IAutoMovieSwivelSeed } from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";

/*
 * A bend the search settled on and the swivel it lies at.
 */
export interface IHumanBendSearchContinued {
  candidate: IHumanBendSearchCandidate;
  seed: IAutoMovieSwivelSeed;
}
