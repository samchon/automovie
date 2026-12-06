import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The hips' travel away from the threat at full intensity, a share of the
 * stature.
 */
export const SHIFT: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.shift",
  novice: 0.018,
  elite: 0.018,
  unit: "",
  scatter: [0.2, 0.12],
  source: {
    type: "provisional",
    missing: "a measured startle pelvis displacement",
  },
};
