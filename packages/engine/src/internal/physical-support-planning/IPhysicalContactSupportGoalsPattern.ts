import type { IAutoMovieFootfallPattern } from "@automovie/interface";

import type {
  AutoMovieEnginePhysicalRecoverySupportGoals,
} from "../../physics/AutoMovieEnginePhysicalRecoverySupportGoals";
import type {
  IPhysicalContactSupportGoalsLimb,
} from "./IPhysicalContactSupportGoalsLimb";

export interface IPhysicalContactSupportGoalsPattern {
  pattern: IAutoMovieFootfallPattern;
  compute: ReturnType<
    typeof AutoMovieEnginePhysicalRecoverySupportGoals.prepareCompute
  >;
  balanced: boolean;
  limbs: readonly IPhysicalContactSupportGoalsLimb[];
}
