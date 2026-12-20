import type { IAutoMovieFilmDeliveryPlan } from "./IAutoMovieFilmDeliveryPlan";

/** One node channel in destination order. */
export interface IAutoMovieFilmDeliveryNode extends IAutoMovieFilmDeliveryPlan.IStream {
  readonly type: "node";
  /**
   * Destination node index.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly node: number;
  readonly property: "translation" | "rotation" | "scale" | "weights";
  readonly pointer?: never;
}
