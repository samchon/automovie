import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/** The context with its settled preparation. */
export interface IResult {
  context: IAutoMovieMotionHumanActionContext;
  rebase: (
    placed: IAutoMovieMotionHumanActionContext,
    offset: number,
  ) => IAutoMovieMotionHumanActionContext;
  settle: (
    placed: IAutoMovieMotionHumanActionContext,
  ) => IAutoMovieMotionHumanActionContext;
}
