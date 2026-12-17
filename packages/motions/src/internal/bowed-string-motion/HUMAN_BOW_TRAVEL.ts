import type {
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanInstrumentStroke,
} from "@automovie/interface";

/** Provisional frog-to-tip shares for both stroke directions. */
export const HUMAN_BOW_TRAVEL: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanBowViolinParams["direction"]>,
    IAutoMovieMotionHumanInstrumentStroke.IBowHair["travel"]
  >
> = {
  down: [0.18, 0.42],
  up: [0.42, 0.18],
};
