import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/*
 * What a stepping solver contributes to a part.
 */
export interface IHumanSteppingResult {
  primitives: IAutoMovieMotionHumanPrimitive[];
  contacts: IAutoMovieMotionHumanContactWindow[];
  events: IAutoMovieMotionEvent[];
}
