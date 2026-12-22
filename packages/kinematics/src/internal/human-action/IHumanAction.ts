import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPosturalMood,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IClockFacts } from "../performance/IClockFacts";
import type { IScoreClock } from "../human-score/IScoreClock";
import type { IForceClock } from "../human-force/IForceClock";
import type { ICutDecay } from "../human-interruption/ICutDecay";
import type { IInterceptBinding } from "../human-intercept/IInterceptBinding";
import type { IAerialClock } from "../human-aerial/IAerialClock";
import type { ILadderClimbClock } from "../human-climb/ILadderClimbClock";
import type { IStepClock } from "../human-step-over/IStepClock";
import type { ISwingClock } from "../human-swing/ISwingClock";
import type { ITravelPlan } from "../human-travel/ITravelPlan";
import type { ITumbleClock } from "../floor-descent/ITumbleClock";

export interface IHumanAction {
  readonly family?: IAutoMovieMotionHumanPrepared["family"];
  /** Acting side selected for each declared inter-event interval. */
  readonly eventSides?: readonly { event: string; limb: "hand" | "foot"; side: "left" | "right" }[];
  readonly score?: IScoreClock;
  readonly force?: IForceClock;
  readonly intercept?: Omit<IInterceptBinding, "terminal"> & {
    /** A solved approach depends on a prefix. A pinned one verifies the named flight at binding. */
    readonly release?: NonNullable<IClockFacts["releases"]>[number];
  };
  /**
   * Where the first key of a further pass of a loop puts the root, in the frame
   * the pass is entered in. The pass takes it out of the place it enters at, as
   * `IClosedLoop.opening` says. Absent, it enters at the root's own place.
   */
  readonly opening?: IAutoMovieRigidTransform;
  readonly barEntry?: IAutoMovieRigidTransform;
  readonly standingEntry?: IAutoMovieRigidTransform;
  readonly cues?: IAutoMovieMotionHumanPrepared["cues"];
  readonly ladder?: ILadderClimbClock;
  /** What a stride over an obstacle measured of it. Its steps are in `travel`. */
  readonly step?: IStepClock;
  readonly aerial?: IAerialClock;
  /** The free swing of a hanging body. A flight in the same action opens where the hands let go. */
  readonly swing?: ISwingClock;
  /** The steps of a route, a flight of stairs or a stride over an obstacle. */
  readonly travel?: ITravelPlan;
  readonly tumble?: ITumbleClock;
  readonly travelOffset?: number;
  /** What the carriage of the performer's style says about their steps, where the action leaves it open. */
  readonly mood?: Pick<IAutoMovieMotionHumanPosturalMood, "stanceWidth" | "cadence">;
  /**
   * How the motion that this action has at its cut goes over into the action that
   * enters there. Absent, that action begins from the pose alone.
   */
  readonly carry?: ICutDecay;
  readonly row: Reader.IAction;
  readonly parts: readonly IHumanAction.Part[];
}

export namespace IHumanAction {
  export type Part = Context.IData<IAutoMovieMotionHumanOperand | Exclude<IAutoMovieMotionHumanPart, { type: "input" }>>;
}
