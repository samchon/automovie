import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The factor on a gesture's size for one performer and one gesture: the same
 * nominal size at every skill, scattered from performance to performance and
 * from performer to performer, less for a practised performer, as a striking
 * amplitude varies 12 % for a novice and 3 % for an expert (Bril et al. 2010,
 * J Exp Psychol Hum Percept Perform 36:825).
 */
export const GESTURE_AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
  key: "gesture.amplitude",
  novice: 1,
  elite: 1,
  unit: "",
  axis: "path",
  scatter: [0.12, 0.03],
  source: {
    type: "provisional",
    missing:
      "the trial-to-trial spread of a communicative gesture's amplitude by skill; the striking amplitude's spread stands in",
  },
};
