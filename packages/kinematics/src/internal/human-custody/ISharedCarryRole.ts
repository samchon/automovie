import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** One performer's own statement of a load that several hands carry. */
export interface ISharedCarryRole {
  readonly row: Reader.IAction;
  readonly part: Extract<IHumanAction.Part, { type: "custodyShare" }>;
}
