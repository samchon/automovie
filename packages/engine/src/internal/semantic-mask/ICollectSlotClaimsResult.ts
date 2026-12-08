import { IAutoMovieSemanticMaskGap } from "@automovie/interface";

import type { IClaim } from "./IClaim";

export interface ICollectSlotClaimsResult {
  claims: IClaim[];
  unaddressed: IAutoMovieSemanticMaskGap[];
}
