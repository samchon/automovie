import type { IAutoMovieHumanReferenceOutlines } from "@automovie/interface";

export const GLUTEAL_FOOTPRINT: IAutoMovieHumanReferenceOutlines.IGlutealFootprint =
  {
    female: {
      reading: "test_human_estimate_mass_footprints",
      normalization:
        "as BREAST_FOOTPRINT, about the buttock's most posterior point, per stature",
      consumers:
        "trunk/AutoMovieHumanMassInterim.gluteal and glutealAmplitude",
      people: "two women (f1, f2), four sides",
      values: {
        amplitude: 0.0076,
        up: 0.0359,
        down: 0.0581,
        lateral: 0.0244,
        medial: 0.0167,
        halfPointWidth: 0.0327,
      },
      spreads: {
        amplitude: 0.0051,
        up: 0.0103,
        down: 0.0518,
        lateral: 0.0052,
        medial: 0.0109,
        halfPointWidth: 0.0003,
      },
    },
    male: {
      reading: "test_human_estimate_mass_footprints",
      normalization:
        "as BREAST_FOOTPRINT, about the buttock's most posterior point, per stature",
      consumers:
        "trunk/AutoMovieHumanMassInterim.gluteal and glutealAmplitude",
      people: "two men (m1, m2), four sides",
      values: {
        amplitude: 0.0063,
        up: 0.0253,
        down: 0.0365,
        lateral: 0.0194,
        medial: 0.0208,
        halfPointWidth: 0.0293,
      },
      spreads: {
        amplitude: 0.0048,
        up: 0.0049,
        down: 0.0204,
        lateral: 0.0099,
        medial: 0.0029,
        halfPointWidth: 0.0037,
      },
    },
  };
