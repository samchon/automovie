import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import type { IMotionPlacementProjection } from "./IMotionPlacementProjection";

/** Occurrence inputs, narrowed by the compiled placement's timing policy. */
export interface IMotionPlacementBinding extends Pick<
  IAutoMovieMotionHumanBinding, "family" | "decisive" | "interrupts" | "yields" | "balance"
> {
  /** Additional instant on a successful fixed clock, in action seconds. */
  readonly event?: IAutoMovieMotionEvent;
  /** Select the summary layer from the actual span after placement. */
  readonly project?: (
    context: IAutoMovieMotionHumanActionContext,
    action: IAutoMovieMotionHumanActionPlan,
    motion: IHumanPlan,
  ) => IMotionPlacementProjection;
}
