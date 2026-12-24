import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { IFaults } from "./IFaults";

/** One thing that a movement has to meet over a time. */
export interface IRequirement {
  /** The statement or limit. */
  readonly of: IAutoMovieStagingOpponent;

  /** Number of the statement, or -1. */
  readonly statement: number;

  /** Numbers of the bodies concerned. */
  readonly bodies: readonly number[];

  /** All roots and coordinates whose movement can change the answer. */
  readonly reads: readonly IAutoMovieResolvedPart.IUnknown[];

  /** Seconds in which it is asked. */
  readonly interval: IAutoMovieMotionInterval;

  /** Times whose state every answer reads, such as the second from which a value is kept. */
  readonly anchors: readonly IAutoMovieMotionInterval[];

  /** Number of the frame of the statement whose wanted place it reads. Absent, none. */
  readonly target?: number;

  /** Whether it reads when nothing bears the bodies. */
  readonly flights?: boolean;

  /** Test it over a part of that time. */
  readonly test: (interval: IAutoMovieMotionInterval) => IFaults;
}
