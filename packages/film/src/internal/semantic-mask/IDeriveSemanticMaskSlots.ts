import { IAutoMovieSemanticMaskGap } from "@automovie/interface";

import type { IClaim } from "./IClaim";

export interface IDeriveSemanticMaskSlots {
  claims: IClaim[];
  unaddressed: IAutoMovieSemanticMaskGap[];
}
