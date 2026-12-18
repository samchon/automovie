import type { IAutoMovieMotionHumanGesture } from "@automovie/interface";

/**
 * The celebrating fist pump these scenes stage: the fist at eye height in
 * line with the shoulder, under half an arm ahead, so it stands clear of the
 * face in silhouette, dropping a fifth of the arm on each pump. A staging
 * choice for these scenes, not a measurement.
 */
export const FIST_PUMP: IAutoMovieMotionHumanGesture.IParamsPump = {
  place: {
    out: { shares: { shoulderHalfWidth: 1 } },
    up: { shares: { eyeHeight: 1 } },
    forward: { shares: { upperArm: 0.45, forearm: 0.45 } },
  },
  drop: 0.2,
};
