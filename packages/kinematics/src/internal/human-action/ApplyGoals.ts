import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

export interface ApplyGoals {
  (instant: Reader.IInstant, owner: Reader.ISubject):
    IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject>;
  /** Valid only on a stationary base with a fixed world target. */
  readonly windows?: readonly Reader["interval"][];
  readonly spans?: readonly {
    start: number;
    end: number;
    rates: ReadonlyMap<AutoMovieHumanoidBone, number>;
  }[];
}
