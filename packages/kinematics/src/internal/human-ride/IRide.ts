import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IPreparedGoals } from "../human-goals/IPreparedGoals";
import type { RideRoot } from "./RideRoot";

/** What riding states: where the carrier takes each rider, and what the rider keeps of it. */
export interface IRide extends IPreparedGoals {
  readonly contacts: readonly Reader.IContact[];
  /** The reference root of each rider while something carries it. */
  readonly roots: ReadonlyMap<string, RideRoot>;
  /** Film seconds in which the carrier, not the rider's own balance, keeps the body up. */
  readonly unbalanced: ReadonlyMap<string, readonly Reader.IAction["interval"][]>;
}
