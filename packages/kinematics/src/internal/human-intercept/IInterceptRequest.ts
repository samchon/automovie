import type {
  IAutoMovieMotionHumanPartIntercept,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";

export interface IInterceptRequest {
  readonly performer: string;
  readonly action: string;
  readonly occurrence: IAutoMovieMotionOccurrence;
  readonly part: IAutoMovieMotionHumanPartIntercept;
  readonly start: number;
  readonly give: number;
}
