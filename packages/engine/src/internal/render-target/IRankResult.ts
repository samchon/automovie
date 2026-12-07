import { IAutoMovieRenderContributor } from "@automovie/interface";

import type { IRankResultPasses } from "./IRankResultPasses";

export interface IRankResult {
  contributors: IAutoMovieRenderContributor[];
  omittedContributors: number;
  omittedCost: number;
  passes: IRankResultPasses | null;
}
