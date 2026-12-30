import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { IFaults } from "./IFaults";
import type { KeptPart } from "./KeptPart";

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

  /** Subset of `reads` permitted to move to correct a violation. Absent, all of `reads`. */
  readonly writes?: readonly IAutoMovieResolvedPart.IUnknown[];

  /** Seconds in which it is asked. */
  readonly interval: IAutoMovieMotionInterval;

  /** Times whose state every answer reads, such as the second from which a value is kept. */
  readonly anchors: readonly IAutoMovieMotionInterval[];

  /** Names what it asks of a statement that asks for several things. Absent, that is its place or its value. */
  readonly part?: string;

  /** Number of the frame of the statement whose wanted place it reads. Absent, none. */
  readonly target?: number;

  /** Whether it reads when nothing bears the bodies. */
  readonly flights?: boolean;

  /** Speed and acceleration read phase lengths and the boundaries between faults. */
  readonly readsRates?: true;

  /**
   * All bodies from which a blow can reach those that it asks about, when it reads what may change a
   * speed at once. Absent, it reads nothing of the kind.
   */
  readonly struck?: readonly number[];

  /** Test it over a part of that time, but for what stands from the last look. */
  readonly test: (
    interval: IAutoMovieMotionInterval,
    kept: KeptPart,
  ) => IFaults;
}
