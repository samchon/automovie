import type {
  IAutoMovieMotionHumanQuantityAnticipation as Anticipation,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/** How long before a movement a body prepares, where its discipline measured no range of its own. */
export const ANTICIPATION_RANGES: Readonly<Record<Anticipation["of"], IAutoMovieMotionHumanVariation.IRange>> = {
  gaze: {
    key: "variation.quietEye",
    novice: 0.357,
    elite: 0.972,
    unit: "s",
    axis: "anticipation",
    source: {
      type: "cited",
      citation: "Vickers 1996, J Exp Psychol Hum Percept Perform 22:342, near-expert and expert basketball free throws",
    },
  },
  posture: {
    key: "variation.anticipation",
    novice: 0.03,
    elite: 0.1,
    unit: "s",
    axis: "anticipation",
    source: {
      type: "provisional",
      missing: "the onset of anticipatory postural adjustments before a voluntary movement, by skill",
    },
  },
};
