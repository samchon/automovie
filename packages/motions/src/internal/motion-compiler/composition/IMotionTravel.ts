import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { baseRoute } from "../../base/baseRoute";
import type { baseTravel } from "../../base/baseTravel";

/** One route from the entry stance. Placement supplies only its clock window. */
export interface IMotionTravel {
  readonly measured: ReturnType<typeof baseRoute>;
  /** Report measurement, clock and placement findings in stage order. */
  place<Instant extends string>(
    window: Pick<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases" | "start" | "end">,
    clock?: Pick<ReturnType<typeof baseRoute>, "warnings">,
  ): ReturnType<typeof baseTravel<Instant>>;
}
