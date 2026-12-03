import type { IAutoMovieMotionHumanLayerFactory } from "./IAutoMovieMotionHumanLayerFactory";
import type { IAutoMovieMotionHumanLayerValue } from "./IAutoMovieMotionHumanLayerValue";

/** A tagged layer source that runs inside one window. */
export type IAutoMovieMotionHumanLayerWindowSource =
  | IAutoMovieMotionHumanLayerValue
  | IAutoMovieMotionHumanLayerFactory;
