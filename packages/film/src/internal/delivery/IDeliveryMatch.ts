import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IDeliverySpan } from "./IDeliverySpan";

/** One played span with the destination of each channel of its clip. */
export interface IDeliveryMatch {
  readonly span: IDeliverySpan;
  /** In the order of the channels. Undefined for a channel that the writer left out and has told. */
  readonly bindings: readonly (IAutoMovieFilmDeliveryPlan.IBinding | undefined)[];
}
