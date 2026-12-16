import type { IAutoMovieImplicitRegion } from "@automovie/interface";
import type { IWorkerReply } from "./IWorkerReply";

/** Region fits in assigned order, retaining empty results. */
export interface IFitReply extends IWorkerReply {
  readonly fields: readonly (IAutoMovieImplicitRegion | null)[];
}
