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
  readonly fixed?: IAutoMovieRigidTransform;
  /** Wrist-relative working frame for a rigid stroke. */
  readonly material?: IAutoMovieRigidTransform;
  readonly independent?: (instant: Reader.IInstant) => ReturnType<IHandStage["wrist"]>;
  wrist(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
    returningStroke?: boolean,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieCompilerFinding, null>;
}
