import type { IAutoMovieMotionHumanLayerWholeFilm } from "./IAutoMovieMotionHumanLayerWholeFilm";
import type { IAutoMovieMotionHumanLayerWindowSource } from "./IAutoMovieMotionHumanLayerWindowSource";

/** A tagged layer source: the whole film or one window. */
export type IAutoMovieMotionHumanLayerSource =
  | IAutoMovieMotionHumanLayerWholeFilm
  | IAutoMovieMotionHumanLayerWindowSource;
