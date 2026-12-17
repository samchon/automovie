import type {
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/**
 * State the pace of working a control: one nominal value at every skill, which
 * scatters less for a practised performer.
 *
 * @see Bril et al. 2010: trial-to-trial variability falls with skill
 */
export function declareHumanOperatingPace(
  nominal: number,
  unit: IAutoMovieMotionHumanVariation.IRange["unit"],
): IAutoMovieMotionHumanPhasesRanged {
  return {
    type: "range",
    range: {
      key: "operate.rate",
      novice: nominal,
      elite: nominal,
      unit,
      axis: "timing",
      scatter: [0.15, 0.05],
      source: {
        type: "provisional",
        missing:
          "the speed of pressing, turning and sliding household controls by practice",
      },
    },
  };
}
