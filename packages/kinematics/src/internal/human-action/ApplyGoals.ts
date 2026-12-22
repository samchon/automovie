import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyTerms } from "../body-solve/IBodyTerms";

export interface ApplyGoals {
  (instant: Reader.IInstant, owner: Reader.ISubject):
    IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject>;
  /** The seconds at which a goal begins, arrives, leaves or ends. */
  readonly times?: readonly number[];
  /** Whether a limb travels in joint angles at an instant, towards or from its goal. */
  loose?(limb: AutoMovieHumanLimb, instant: Reader.IInstant): boolean;
  /** The terms on which a limb keeps its goal at an instant, null without any. */
  terms?(limb: AutoMovieHumanLimb, instant: Reader.IInstant): IBodyTerms | null;
  /** What the final pose misses of the constraints that goals check for themselves. */
  check?(instant: Reader.IInstant, subject: Reader.ISubject): readonly IAutoMovieCompilerFinding[];
  /** Valid only on a stationary base with a fixed world target. */
  readonly windows?: readonly Reader["interval"][];
  readonly spans?: readonly {
    start: number;
    end: number;
    rates: ReadonlyMap<AutoMovieHumanoidBone, number>;
  }[];
}
