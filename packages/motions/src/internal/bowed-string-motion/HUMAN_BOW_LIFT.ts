import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Provisional proficiency range for lifting the bow clear. */
export const HUMAN_BOW_LIFT: IAutoMovieMotionHumanVariation.IRange = {
  key: "bowViolin.lift",
  novice: 0.4,
  elite: 0.3,
  unit: "s",
  axis: "speed",
  source: {
    type: "provisional",
    missing: "the time to lift the bow clear after a stroke by violin proficiency",
  },
};
