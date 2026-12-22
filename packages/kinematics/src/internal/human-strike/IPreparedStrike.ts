import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IStrikeLocator } from "./IStrikeLocator";

export interface IPreparedStrike {
  readonly arms: readonly IGoalTrack[];
  /** Blows of a part that no limb ends at, and forearms offered against a blow. */
  readonly pins: readonly IBodyPin[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
  readonly locators: readonly IStrikeLocator[];
}
