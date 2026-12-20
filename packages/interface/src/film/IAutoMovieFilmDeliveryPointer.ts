import type { IAutoMovieFilmDeliveryPlan } from "./IAutoMovieFilmDeliveryPlan";

/** A KHR_animation_pointer target without a node index. */
export interface IAutoMovieFilmDeliveryPointer extends IAutoMovieFilmDeliveryPlan.IStream {
  readonly type: "pointer";
  readonly pointer: `/${string}`;
  readonly node?: never;
}
