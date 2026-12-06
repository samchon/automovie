import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/*
 * Turn over while lying. The body turns about its own long axis
 * (`AutoMovieMotionHumanPose.lying`) from the position it lies in to the
 * requested one, a quarter turn at a time, through each side posture between;
 * a turn between the back and the front passes the `via` side. The limbs go
 * from one quarter's posture to the next (`lieDown`'s postures: the arms and
 * the uppermost knee come over first in the side posture, provisional angles),
 * the pelvis keeps its place over the support and the lowest collider rests on
 * the floor or the named surface at every second (`AutoMovieMotionHumanPose.keys`
 * with a support and a pivot). Each quarter turn takes about a second
 * (`QUARTER`, provisional), varied by the performer's skill, style and seed.
 * A body not lying is refused.
 *
 * Events: `turning` at the start, the position turned to (`supine`,
 * `lateralLeft`, `prone` or `lateralRight`) and `settled` when the turn ends.
 */

/**
 * Seconds of each quarter turn, read at the performer's skill and scattered
 * per performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
 */
export const QUARTER: IAutoMovieMotionHumanVariation.IRange = {
  key: "turnOver.quarter",
  novice: 1,
  elite: 1,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of a lying adult's quarter turn onto the next side, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
