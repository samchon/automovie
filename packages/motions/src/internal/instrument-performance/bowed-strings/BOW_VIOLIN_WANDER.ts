import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { WANDER_NOVICE as BOW_VIOLIN_DATA_WANDER_NOVICE } from "../../music/bow-violin-data/WANDER_NOVICE";
import { WANDER_ELITE as BOW_VIOLIN_DATA_WANDER_ELITE } from "../../music/bow-violin-data/WANDER_ELITE";

// Konczak, Vander Velden and Jaeger (2009, DOI 10.3200/JMBR.41.3.243-252)
// measured less proximal excursion with practice. The elbow height used here
// and its 1 Hz band are provisional models of that directional effect.
export const BOW_VIOLIN_WANDER: IAutoMovieMotionHumanVariation.IRange = {
  key: "bowViolin.elbowWander",
  novice: BOW_VIOLIN_DATA_WANDER_NOVICE,
  elite: BOW_VIOLIN_DATA_WANDER_ELITE,
  unit: "m",
  axis: "path",
  source: {
    type: "provisional",
    missing: "the bowing elbow's height excursion by violin proficiency",
  },
};
