import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhaseTiming } from "../phase-clock/IPhaseTiming";
import type { IFixedHumanPlan } from "./IFixedHumanPlan";

/** A final placement may pass its independent subplans to the same action. */
export interface IFixedHumanHandover extends IAutoMovieMotionHumanActionContext.IHandover {
  /** Whether the current attempt is the placement pass (before settlement). */
  placing?: boolean;
  /** Set when placement deferred work to settlement (e.g. `plan.prepare` or `plan.stop`). */
  dependent?: boolean;
  /** The unique sequence spanning the placed action, for settlement only. */
  placedSequence?: IPhaseTiming;
  fixed?: {
    /** Travel-dependent phase clocks in this placement, including silent boundaries. */
    sequences?: IPhaseTiming[];
    walk: IFixedHumanPlan<IAutoMovieResult<
      IAutoMovieMotionHumanStep.IPreparedWalk,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanStep.IPreparedWalk | null
    >>;
    support: IFixedHumanPlan<IAutoMovieResult<
      IAutoMovieMotionHumanActionPlan,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanActionPlan | null
    >>;
    mount: IFixedHumanPlan<IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null>>;
  } | undefined;
}
