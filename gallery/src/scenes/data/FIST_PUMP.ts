import type { IAutoMovieMotionHumanGesture } from "@automovie/interface";

/**
 * The celebrating fist pump these scenes stage: the fist at eye height in
 * line with the shoulder, a fifth of the arm further ahead than near, so it
 * stands clear of the face in silhouette, dropping a fifth of the arm on each
 * pump. A staging choice for these scenes, not a measurement.
 */
export const FIST_PUMP: IAutoMovieMotionHumanGesture.IParamsPump = {
  place: {
    at: { height: "eye", lateral: "shoulder", distance: "near" },
    nudge: { forward: 0.2 },
  },
  drop: 0.2,
};
