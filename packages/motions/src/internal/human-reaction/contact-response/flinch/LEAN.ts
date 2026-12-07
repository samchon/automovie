import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The trunk's tilt away from the threat at full intensity, degrees: a quarter
 * of the 45 degree forward pitch at which a reacher steps instead.
 */
export const LEAN: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.lean",
  novice: 11.25,
  elite: 11.25,
  unit: "degrees",
  scatter: [0.2, 0.12],
  source: {
    type: "provisional",
    missing: "a measured startle trunk excursion",
  },
};
