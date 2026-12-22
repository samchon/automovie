import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHold } from "../human-custody/IHold";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IWearTie } from "./IWearTie";

export interface IDressingPlan {
  readonly arms: readonly IGoalTrack[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
  readonly custody: readonly Reader.ICustody[];
  /** The holds in which a hand lifts a worn prop off, each at the row of its custody. */
  readonly holds: readonly IHold[];
  /** The ties that the bodies must not stretch. */
  readonly ties: readonly IWearTie[];
  /** What the wearers and the fastening hands touch. The holds publish their own grips. */
  readonly contacts: readonly Reader.IContact[];
}
