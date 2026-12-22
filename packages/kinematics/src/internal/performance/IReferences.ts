import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodySupports } from "../body-solve/IBodySupports";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { ICustodyPlan } from "../human-custody/ICustodyPlan";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPreparedRelease } from "../human-release/IPreparedRelease";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { prepareActorReads } from "./prepareActorReads";
import type { prepareDraft } from "./prepareDraft";

/**
 * Where every law puts the limbs, the props and the bearings, before any body
 * answers for it.
 */
export interface IReferences {
  /** The performance without the actions that no law could bind. */
  readonly snapshot: IPerformanceSnapshot;
  readonly draft: prepareDraft.IDraft;
  readonly fits: prepareActorReads.Fits;
  readonly held: ICustodyPlan;
  /** The hands on the props. */
  readonly grips: readonly IGoalTrack[];
  /** The limbs of all other goals. */
  readonly arms: readonly IGoalTrack[];
  readonly contacts: readonly Reader.IContact[];
  /** What every law says about the bearings of a performer, beside the contacts. */
  readonly supports: ReadonlyMap<string, IBodySupports>;
  readonly locators: readonly IStrikeLocator[];
  /** What leaves the hands, null where nothing does. */
  readonly release: IPreparedRelease | null;
  /** The parts that a law has answered. */
  readonly consumed: ReadonlySet<IHumanAction.Part>;
}
