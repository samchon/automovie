import type {
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IHandStage {
  readonly start: number;
  readonly end: number;
  readonly contact: IAutoMovieHumanLimbGoal["contact"];
  readonly limits: IAutoMovieHumanLimbGoal["limits"];
  readonly touch?: true;
  wrist(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieCompilerFinding, null>;
}
