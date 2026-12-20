import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "./IGoalTrack";

export interface IPreparedGoals {
  readonly arms: readonly IGoalTrack[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
}
