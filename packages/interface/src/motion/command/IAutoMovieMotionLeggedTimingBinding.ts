import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionTrajectory } from "../trajectory/IAutoMovieMotionTrajectory";
import type { IAutoMovieMotionLeggedTimingMeasured } from "./IAutoMovieMotionLeggedTimingMeasured";
import type { IAutoMovieMotionLeggedTimingModel } from "./IAutoMovieMotionLeggedTimingModel";

/**
 * Timing can be requested without building a performer or a display rig.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionLeggedTimingBinding {
  /** The input category. */
  readonly type: "leggedTiming";

  /** Name in the binding environment. */
  readonly name: string;

  /** Gait facts and an authored course. The compiler plans the trajectory. */
  readonly value: IAutoMovieMotionLeggedTimingBinding.IValue;
}

export namespace IAutoMovieMotionLeggedTimingBinding {
  /** Choose one source of body dimensions for the entire shared clock. */
  export type IValue =
    | IAutoMovieMotionLeggedTimingMeasured
    | IAutoMovieMotionLeggedTimingModel;

  /** Gait and trajectory inputs common to both timing sources. */
  export interface ICourse extends Omit<
    IAutoMovieMotionLegged.IProps<string, string, string>,
    "trajectory" | "body"
  > {
    readonly trajectory: IAutoMovieMotionTrajectory.ITrajectory;
  }
}
