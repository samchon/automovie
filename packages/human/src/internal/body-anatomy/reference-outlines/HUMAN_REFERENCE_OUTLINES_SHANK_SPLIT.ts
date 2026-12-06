import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The shank's lateral share about its bone line, ankle 0 to knee 1. */
export const HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_leg_split",
  normalization:
    "share from the ankle pack cut to the inferred midpatella height; world-horizontal Z breadth split about the line between nearest ankle/knee loops' arithmetic point means, not measured bone centres",
  consumers: "leg/AutoMovieHumanLegLaws (the lateral split)",
  columns: ["lateral"],
  rows: [
    { share: 0.1, values: { lateral: 0.512 }, spreads: { lateral: 0.048 } },
    { share: 0.2, values: { lateral: 0.544 }, spreads: { lateral: 0.04 } },
    { share: 0.3, values: { lateral: 0.558 }, spreads: { lateral: 0.033 } },
    { share: 0.4, values: { lateral: 0.561 }, spreads: { lateral: 0.033 } },
    { share: 0.5, values: { lateral: 0.559 }, spreads: { lateral: 0.034 } },
    { share: 0.6, values: { lateral: 0.57 }, spreads: { lateral: 0.034 } },
    { share: 0.7, values: { lateral: 0.592 }, spreads: { lateral: 0.04 } },
    { share: 0.8, values: { lateral: 0.595 }, spreads: { lateral: 0.046 } },
    { share: 0.9, values: { lateral: 0.557 }, spreads: { lateral: 0.046 } },
  ],
};
