import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IStrikeLocator } from "./IStrikeLocator";

export interface IStrikeTrack {
  readonly track: IGoalTrack;
  readonly point: NonNullable<IStrikeLocator["point"]>;
}
