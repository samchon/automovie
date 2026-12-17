import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Flight mechanics bound to a single release on the push clock. */
export interface IStagedFlight<P extends object, Instant extends string> {
  readonly release: Instant;
  readonly decisive: string;
  solve(
    context: IAutoMovieMotionHumanActionContext<P>,
  ): IAutoMovieResult<IAutoMovieMotionHumanFlight.ISolved, IAutoMovieMotionError, null>;
  sequence(
    context: IAutoMovieMotionHumanActionContext<P>,
    duration: number,
  ): IAutoMovieResult<IAutoMovieMotionHumanPhases<Instant>, IAutoMovieMotionError, null>;
  push(
    context: IAutoMovieMotionHumanActionContext<P>,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    velocity: IAutoMovieVector3,
  ): IAutoMovieResult<IAutoMovieMotionHumanFlight.IPreparedTakeoff, IAutoMovieMotionError, null>;
  /** A change to the launch velocity must carry its matching prepared push. */
  refine?(
    context: IAutoMovieMotionHumanActionContext<P>,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    release: number,
    solved: IAutoMovieMotionHumanFlight.ISolved,
    velocity: IAutoMovieVector3,
    launched: IAutoMovieMotionHumanFlight.IPreparedTakeoff,
  ): { velocity: IAutoMovieVector3; launched: IAutoMovieMotionHumanFlight.IPreparedTakeoff };
  fly(
    over: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    velocity: IAutoMovieVector3,
    release: number,
    context: IAutoMovieMotionHumanActionContext<P>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart | IAutoMovieMotionHumanFlight.IPreparedRotate,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;
}
