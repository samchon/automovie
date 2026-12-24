import type {
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IHandStage {
  readonly start: number;
  readonly end: number;
  readonly contact: IAutoMovieHumanLimbGoal["contact"];
  readonly limits: IAutoMovieHumanLimbGoal["limits"];
  readonly touch?: true;
  readonly fixed?: IAutoMovieRigidTransform;
  /** Parallel passage through a measured opening, before and after a closed trace. */
  readonly passage?: { edge: IAutoMovieRigidTransform; above: IAutoMovieRigidTransform };
  /** Wrist-relative working frame for a rigid stroke. */
  readonly material?: IAutoMovieRigidTransform;
  /** Decisive stage instants (knots, beat crests, stroke extrema) for swivel & span certification. */
  readonly decisive?: readonly number[];
  /** Solved free contact spin angle in degrees, used to preserve continuity across multi-stage reaches. */
  readonly solvedSpin?: number;
  readonly independent?: (
    instant: Reader.IInstant,
  ) => ReturnType<IHandStage["wrist"]>;
  wrist(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
    returningStroke?: boolean,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieCompilerFinding, null>;
}
