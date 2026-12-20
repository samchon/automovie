import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IGoalTrack {
  readonly performer: string;
  readonly action: string;
  readonly limb: AutoMovieHumanLimb;
  readonly start: number;
  readonly end: number;
  at(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal | null, IAutoMovieCompilerFinding, null>;
}
