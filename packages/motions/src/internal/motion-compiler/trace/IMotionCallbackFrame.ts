import type {
  IAutoMovieScheduleCallbackError,
  IAutoMovieScheduleSite,
} from "@automovie/interface";

import type { IMotionSettlementBinding } from "./IMotionSettlementBinding";

/** A reached scheduling callback, kept only until its matching exit. */
export interface IMotionCallbackFrame {
  readonly binding: IMotionSettlementBinding;
  readonly axis: IAutoMovieScheduleCallbackError["axis"];
  readonly site: IAutoMovieScheduleSite;
  failed: boolean;
}
