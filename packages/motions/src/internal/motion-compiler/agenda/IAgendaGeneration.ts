import type {
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionAgendaRoutesBinding,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

/** One agenda plan owned by one compiled occurrence. */
export interface IAgendaGeneration {
  /** The declared agenda it was planned from. */
  readonly agenda: IAutoMovieMotionAgenda;
  /** The routes binding it was planned with. */
  readonly routes: IAutoMovieMotionAgendaRoutesBinding;
  /** The plan, or the refusals of the agenda and its routes. */
  readonly result: IAutoMovieResult<IAutoMovieMotionAgendaPlan, IAutoMovieMotionError, null>;
}
