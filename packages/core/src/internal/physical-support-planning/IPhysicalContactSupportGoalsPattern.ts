import type { IAutoMovieFootfallPattern } from "@automovie/interface";

import type {
  AutoMovieCorePhysicalRecoverySupportGoals,
} from "../../physics/contact/AutoMovieCorePhysicalRecoverySupportGoals";
import type {
  IPhysicalContactSupportGoalsLimb,
} from "./IPhysicalContactSupportGoalsLimb";

export interface IPhysicalContactSupportGoalsPattern {
  pattern: IAutoMovieFootfallPattern;
  compute: ReturnType<
    typeof AutoMovieCorePhysicalRecoverySupportGoals.prepareCompute
  >;
  balanced: boolean;
  limbs: readonly IPhysicalContactSupportGoalsLimb[];
}
