import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

/**
 * The record of `IThrowInReleaseResult`'s site.
 */
export type IThrowInReleaseResult = {
  contacts: IAutoMovieMotionHumanContactWindow[];
  launches: IAutoMovieMotionPropLaunch[];
};
