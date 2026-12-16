import type { IAutoMovieImplicitRegion } from "@automovie/interface";

/** Region fit paired with the task index before queue scheduling. */
export interface IQueuedFitReplyItem {
  readonly index: number;
  readonly field: IAutoMovieImplicitRegion | null;
}
