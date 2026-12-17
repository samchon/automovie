import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";
import type { IGraspDemandScore } from "../grasp/IGraspDemandScore";
import type { IHumanAidWalkGripHand } from "../mobility-aids/support-steps/IHumanAidWalkGripHand";
import type { IGripFits } from "../motion-compiler/contact/IGripFits";
import type { IPhaseTiming } from "../phase-clock/IPhaseTiming";
import type { IRideFootFits } from "../rider-placement/riding/IRideFootFits";
import type { IFixedHumanPlan } from "./IFixedHumanPlan";

/** A final placement may pass its independent subplans to the same action. */
export interface IFixedHumanHandover extends IAutoMovieMotionHumanActionContext.IHandover {
  /** Whether the current attempt is the placement pass (before settlement). */
  placing?: boolean;
  /** Set when placement deferred work to settlement (e.g. `plan.prepare` or `plan.stop`). */
  dependent?: boolean;
  /** Whether preparation selected a path based on the right to move a placed cue. */
  paceRead?: boolean;
  /** Search builders can interleave. Count each reached support in this pass only. */
  gripOrdinals?: Partial<Record<"pushGrips" | "affordanceGrips" | "pickupGrips", number>>;
  /** The unique sequence spanning the placed action, for settlement only. */
  placedSequence?: IPhaseTiming;
  fixed?: {
    /** Placed leg fits, consumed by the ride that rechecks both plates. */
    rideFeet?: IRideFootFits;
    /** The walking grips at the placed aid frames and their matching body stations. */
    aidGrip?: IFixedHumanPlan<IAutoMovieResult<readonly IHumanAidWalkGripHand[], IAutoMovieMotionError, null>>;
    /** Travel-dependent phase clocks in this placement, including silent boundaries. */
    sequences?: IPhaseTiming[];
    /** Fixed hand demands in stroke order, without the fitted poses. */
    grasp?: IFixedHumanPlan<IGraspDemandScore>[];
    /** Initial candidate poses at one shared entry stance. */
    placements?: IFixedHumanPlan<IAutoMovieResult.ISuccess<IFitted>>[];
    /** Candidate arm fits before the independent material and display checks. */
    pushGrips?: IGripFits[];
    affordanceGrips?: IGripFits[];
    pickupGrips?: IGripFits[];
    /** Accepted handle curves in fit order, before displayed contact checks. */
    push?: IFixedHumanPlan<IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, null>>[];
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
