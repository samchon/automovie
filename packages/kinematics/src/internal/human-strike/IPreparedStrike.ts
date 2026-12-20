import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IStrikeLocator } from "./IStrikeLocator";

export interface IPreparedStrike {
  readonly arms: readonly IGoalTrack[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
  readonly locators: readonly IStrikeLocator[];
}
