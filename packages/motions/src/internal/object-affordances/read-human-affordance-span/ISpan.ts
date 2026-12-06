import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

export interface ISpan {
  read: IAutoMovieMotionHumanPropReader;
  found: IAutoMovieAffordance;
  distance: number;
}
