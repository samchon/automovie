import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { IResults as IPreparePaceHumanMotionResults } from "./IResults";

/** A motion and the context it was prepared in, at its time scale. */
export interface IPaced<Motion = IAutoMovieMotionHumanPrepared> {
  /** The context. */
  context: IAutoMovieMotionHumanActionContext;

  /** The motion. */
  motion: Motion;

  /** Prepared results for another preparation of this occurrence. */
  results: IPreparePaceHumanMotionResults;
}
