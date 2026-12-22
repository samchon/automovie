import type { IAutoMovieCompilerRegistry, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IForceAnswer } from "./IForceAnswer";

/** The answer of a body to a disturbance, on the clock that the disturbance sets. */
export interface IForceClock {
  readonly seconds: number;
  readonly anchors: Readonly<Record<string, number>>;
  readonly events: readonly Reader.IAnchor[];
  /** The seconds after the action's start at which the disturbance begins. */
  readonly push: number;
  /** What the body does, null where the declared answer is refused. */
  readonly answer: IForceAnswer | null;
  /** The place of the performance's force that is answered, absent for a declared push. */
  readonly external?: number;
  readonly refusal?: IAutoMovieCompilerRegistry.IRelative<string>;
}
