import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionTrajectory } from "../trajectory/IAutoMovieMotionTrajectory";

/** Timing can be requested without building a performer or a display rig. */
export interface IAutoMovieMotionLeggedTimingBinding {
  /** The input category. */
  readonly type: "leggedTiming";

  /** Name in the binding environment. */
  readonly name: string;

  /** Gait facts and an authored course. The compiler plans the trajectory. */
  readonly value: IAutoMovieMotionLeggedTimingBinding.IValue;
}

export namespace IAutoMovieMotionLeggedTimingBinding {
  export interface IValue
    extends Omit<IAutoMovieMotionLegged.IProps<string, string, string>, "trajectory"> {
    readonly trajectory: IAutoMovieMotionTrajectory.ITrajectory;
  }
}
