import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** A source gesture and a destination placement in action seconds. */
export interface IMotionDelayedStroke {
  readonly strokeContext: IAutoMovieMotionHumanActionContext;
  readonly stroke: IAutoMovieMotionHumanGesture.IPreparedStroke;
  readonly phases: IAutoMovieMotionHumanPhases<string>;
  readonly delay: number;
}
