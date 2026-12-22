import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IBodyTerms } from "../body-solve/IBodyTerms";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "./IGoalTrack";

export interface IPreparedGoals {
  readonly contacts?: readonly Reader.IContact[];
  /** What single contacts of the list leave open, by the contact itself. */
  readonly terms?: ReadonlyMap<Reader.IContact, IBodyTerms>;
  readonly arms: readonly IGoalTrack[];
  /** Parts that no limb ends at and that belong somewhere: an elbow on a chest, a forearm over a neck. */
  readonly pins?: readonly IBodyPin[];
  /** The bodies that a performer bears, by the bearer. */
  readonly loads?: ReadonlyMap<string, readonly IBodyLoad.IWeight[]>;
  readonly consumed: ReadonlySet<IHumanAction.Part>;
}
