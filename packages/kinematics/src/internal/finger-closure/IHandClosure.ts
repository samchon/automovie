import type { IAutoMovieJointPose } from "@automovie/interface";

/** The fingers of a hand that holds something. */
export interface IHandClosure {
  /** The digits as they rest on what the hand holds. */
  readonly closed: readonly IAutoMovieJointPose[];
  /** The same joints open, as the hand comes to it and leaves it. */
  readonly open: readonly IAutoMovieJointPose[];
  /** Metres from the nearest digit to the thing, negative where it is inside, null without a thing. */
  readonly gap: number | null;
}
