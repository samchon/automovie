import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

/** A solved hand path and its clock. Each accepted transport owns the next path. */
export interface IMotionTracedTransport {
  readonly side: AutoMovieHumanSide;
  readonly traced: IAutoMovieMotionHumanPreparedPart;
  readonly phases: IAutoMovieMotionHumanPhases<string>;
  readonly warnings: readonly IAutoMovieMotionError[];
  transport(
    goal: IAutoMovieMotionHumanReach.ITracedGoal,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError>;
}
