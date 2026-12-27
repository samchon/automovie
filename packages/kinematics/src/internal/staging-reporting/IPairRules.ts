import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairMeeting } from "./IPairMeeting";
import type { ITouch } from "./ITouch";

/** Everything that can decide over a pair at one time. */
export interface IPairRules {
  readonly staging: IAutoMovieResolvedStaging;

  /** The time in which all of it holds, by a second inside. */
  readonly second: number;

  /** Last cut when the open time has no readable interior second. */
  readonly until?: number;

  /** The relations of the rig of each body. */
  readonly rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[];

  /** How far the drawn surface of each link of each body stands out of its solids, where that is stated. */
  readonly drawn: readonly (readonly (number | undefined)[])[];

  /** The meetings that hold, with the bodies that belong to both groups now. */
  readonly meetings: readonly (IPairMeeting & {
    readonly bodiesA: ReadonlySet<number>;
    readonly bodiesB: ReadonlySet<number>;
  })[];

  /** The touches that are let through. */
  readonly touches: readonly ITouch[];
}
