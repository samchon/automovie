import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The factor on a gesture's preparation and retraction for one performer and
 * one gesture: the same nominal time at every skill, scattered as a timed
 * movement's duration is, 7 % for an unpractised performer and 2.5 % for a
 * practised one (Wing and Kristofferson 1973's clock variance, as
 * `prepareJitter` reads it).
 */
export const GESTURE_TEMPO: IAutoMovieMotionHumanVariation.IRange = {
  key: "gesture.tempo",
  novice: 1,
  elite: 1,
  unit: "",
  axis: "timing",
  scatter: [0.07, 0.025],
  source: {
    type: "provisional",
    missing:
      "the trial-to-trial spread of a gesture's preparation time by skill; the timed-interval spread stands in",
  },
};
