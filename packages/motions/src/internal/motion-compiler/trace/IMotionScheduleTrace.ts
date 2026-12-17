import type { AutoMovieCoreSchedule } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieScheduleSite,
} from "@automovie/interface";

import type { IMotionSettlementBinding } from "./IMotionSettlementBinding";

/** One resolution pass, including all nested demands and the final result. */
export interface IMotionScheduleTrace {
  readonly callback: AutoMovieCoreSchedule.CallbackObserver;
  readonly current: () => IMotionSettlementBinding;
  readonly refused: (
    cause?: IAutoMovieMotionError.IDroppedAction,
    dropped?: IAutoMovieMotionError.IDroppedAction,
  ) => void;
  readonly final: (site: IAutoMovieScheduleSite) => void;
}
