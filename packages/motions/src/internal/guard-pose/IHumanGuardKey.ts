import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IHumanShownGoalKey } from "../prepared-tracks/IHumanShownGoalKey";

/** One displayed guard key and its fitted arm goals. */
export interface IHumanGuardKey extends IHumanShownGoalKey {
  goals: Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal>;
}
