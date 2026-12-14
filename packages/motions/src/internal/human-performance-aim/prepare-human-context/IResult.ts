import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IPropRead } from "./IPropRead";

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
  settlementDependent: () => boolean;
  readProps: () => readonly IPropRead[];
}
