import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";

/** One hand that closes on the prop's grip and keeps it. */
export interface IAutoMovieMotionHumanPartInterceptGrip {
  readonly type: "grip";

  /** The hand; the one that meets the prop first when absent. */
  readonly side?: AutoMovieHumanSide;
}
