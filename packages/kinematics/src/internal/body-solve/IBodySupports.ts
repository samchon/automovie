import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodyLoad } from "./IBodyLoad";
import type { IBodyPin } from "./IBodyPin";
import type { IBodyTerms } from "./IBodyTerms";

/** What the laws of one performer say about its bearings, beside the contacts themselves. */
export interface IBodySupports {
  /**
   * What single contacts leave open. A contact may be copied or cut short on its
   * way, so it is known by its action, its part and its start.
   */
  readonly terms: readonly {
    readonly contact: Pick<Reader.IContact, "action" | "part" | "start">;
    readonly terms: IBodyTerms;
  }[];
  readonly pins: readonly IBodyPin[];
  /** Film seconds in which the body need not balance by itself. */
  readonly unbalanced: readonly IAutoMovieMotionInterval[];
  /** The bodies that this one bears, and the forces that push it. */
  readonly loads: readonly IBodyLoad[];
}
