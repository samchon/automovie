import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Seconds of each stage between an edge seat and lying on the surface. */
export const LIE_ON_SURFACE_STAGE: IAutoMovieMotionHumanVariation.IRange = {
  key: "lieOnSurface.stage",
  novice: 1.2,
  elite: 1.2,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "timing and trial variation as adults move between an edge seat and lying",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
