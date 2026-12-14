import type {
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
} from "@automovie/interface";

/** A take's contents rederived now, without its version and replay. */
export interface IRederivedMotionTake extends Omit<
  IAutoMovieMotionTake,
  "version" | "replay" | "anchor"
> {
  /** The rederived anchor, when the take has one. */
  anchor?: IAutoMovieMotionTakeAnchor;
}
