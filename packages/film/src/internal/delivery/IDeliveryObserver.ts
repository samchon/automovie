import type { IAutoMovieExportError } from "@automovie/interface";

import type { IDeliveryTarget } from "./IDeliveryTarget";
import type { deliveryFailure } from "./deliveryFailure";

/** Reads of one source clip. A repeated read is answered from memory and costs no sample. */
export interface IDeliveryObserver {
  /** The value of every channel of the clip by its slot, null where it is not readable. */
  observe(
    time: number,
    side: "at" | "before" | "after",
  ): readonly (Float64Array | null)[] | IAutoMovieExportError;
  /** The rate per second of a cubic channel at a knot. */
  rate(
    target: IDeliveryTarget,
    time: number,
    side: "before" | "after",
  ): ArrayLike<number> | IAutoMovieExportError;
  /** Tell what is wrong in a channel that is delivered all the same. */
  tell(...problem: Parameters<typeof deliveryFailure>): void;
}
