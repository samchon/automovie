import type { IHumanShownGoalKey } from "../prepared-tracks/IHumanShownGoalKey";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/** One displayed guard key and its fitted arm goals. */
export interface IHumanGuardKey extends IHumanShownGoalKey {
  goals: Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal>;
}
