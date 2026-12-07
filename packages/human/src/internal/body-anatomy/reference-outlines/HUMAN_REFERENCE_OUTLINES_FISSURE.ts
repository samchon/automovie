import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The palpebral fissure, medial canthus 0 to lateral 1. */
export const HUMAN_REFERENCE_OUTLINES_FISSURE: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_lid_margins",
  normalization:
    "share of the fissure length; upper and lower margin heights per fissure height; forward per fissure length",
  consumers:
    "retained incomplete estimate; no current production reader; SHIN_UPPER_LID is a separate published record",
  columns: ["upper", "lower", "forward"],
  rows: [
    {
      share: 0,
      values: { upper: 0.076, lower: -0.241, forward: 0.121 },
      spreads: { upper: 0.061, lower: 0.123, forward: 0.015 },
    },
    {
      share: 0.1,
      values: { upper: 0.299, lower: -0.277, forward: 0.132 },
      spreads: { upper: 0.078, lower: 0.144, forward: 0.012 },
    },
    {
      share: 0.2,
      values: { upper: 0.471, forward: 0.171 },
      spreads: { upper: 0.089, forward: 0.015 },
    },
    { share: 0.3, values: { forward: 0.204 }, spreads: { forward: 0.022 } },
    { share: 0.4, values: { forward: 0.225 }, spreads: { forward: 0.028 } },
    { share: 0.5, values: { forward: 0.229 }, spreads: { forward: 0.034 } },
    { share: 0.6, values: { forward: 0.192 }, spreads: { forward: 0.028 } },
    { share: 0.7, values: { forward: 0.15 }, spreads: { forward: 0.028 } },
    {
      share: 0.8,
      values: { upper: 0.587, forward: 0.087 },
      spreads: { upper: 0.143, forward: 0.034 },
    },
    {
      share: 0.9,
      values: { upper: 0.515, lower: -0.27, forward: -0.012 },
      spreads: { upper: 0.122, lower: 0.123, forward: 0.028 },
    },
    {
      share: 1,
      values: { upper: 0.369, lower: -0.119, forward: -0.088 },
      spreads: { upper: 0.098, lower: 0.044, forward: 0.02 },
    },
  ],
};
