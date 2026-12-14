import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanGazeContext } from "./IHumanGazeContext";

/** A prepared writer over the current posture, on film seconds. */
export interface IHumanGazeModifier {
  name: string;
  channels: readonly AutoMovieMotionHumanChannel[];
  apply(context: IHumanGazeContext): (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError>;
}
