import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/**
 * The thigh's lateral share about the femur's line, knee 0 toward the crotch
 * 1.
 */
export const HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_thigh_split",
  normalization:
    "share from inferred knee height toward the pack crotch; world-horizontal Z breadth split about the trochanterion/Hara hip-Z proxy to the nearest loop's arithmetic point mean at tibiale plus de Leva knee height, not a measured femoral axis",
  consumers: "leg/AutoMovieHumanLegLaws (the lateral split)",
  columns: ["lateral"],
  rows: [
    { share: 0.1, values: { lateral: 0.49 }, spreads: { lateral: 0.029 } },
    { share: 0.2, values: { lateral: 0.492 }, spreads: { lateral: 0.033 } },
    { share: 0.3, values: { lateral: 0.507 }, spreads: { lateral: 0.031 } },
    { share: 0.4, values: { lateral: 0.522 }, spreads: { lateral: 0.025 } },
    { share: 0.5, values: { lateral: 0.526 }, spreads: { lateral: 0.022 } },
    { share: 0.6, values: { lateral: 0.525 }, spreads: { lateral: 0.02 } },
    { share: 0.7, values: { lateral: 0.526 }, spreads: { lateral: 0.022 } },
    { share: 0.8, values: { lateral: 0.532 }, spreads: { lateral: 0.022 } },
    { share: 0.9, values: { lateral: 0.54 }, spreads: { lateral: 0.023 } },
  ],
};
