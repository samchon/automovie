import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/** An authored digit that touches a target. */
export type IContactDigit = Extract<
  IAutoMovieMotionHumanHand.ISequenceDigit,
  { type: "contact" }
>;
