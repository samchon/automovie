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

  /** An unchanged refusal from the first preparation, before any pacing retry. */
  originalRefusal?: true;

  /** Prepared results for another preparation of this occurrence. */
  results: IPreparePaceHumanMotionResults;
}
