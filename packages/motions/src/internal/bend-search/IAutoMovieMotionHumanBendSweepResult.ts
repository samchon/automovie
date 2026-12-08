import type { IAutoMovieSwivelSeed } from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";

export type IAutoMovieMotionHumanBendSweepResult = {
  candidate: IHumanBendSearchCandidate;
  seed: IAutoMovieSwivelSeed;
};
