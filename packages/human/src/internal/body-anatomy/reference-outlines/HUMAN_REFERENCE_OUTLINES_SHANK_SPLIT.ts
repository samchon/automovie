import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/**
 * The shank's lateral share about its bone line, ankle 0 to knee 1. Generated
 * by `convertHumanBodyShape` from MakeHuman's average young woman and man
 * (MPFB2 d9648f3257, CC0).
 */
export const HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "convertHumanBodyShape",
  normalization: "level cuts between the ankle's and the knee's joint heights; breadth split about the line of both joints",
  consumers: "leg/AutoMovieHumanLegLaws (the lateral split)",
  columns: ["lateral"],
  rows: [
    { share: 0.1, values: { lateral: 0.6478 }, spreads: { lateral: 0.0012 } },
    { share: 0.2, values: { lateral: 0.6609 }, spreads: { lateral: 0.0459 } },
    { share: 0.3, values: { lateral: 0.6257 }, spreads: { lateral: 0.0587 } },
    { share: 0.4, values: { lateral: 0.6036 }, spreads: { lateral: 0.0532 } },
    { share: 0.5, values: { lateral: 0.5845 }, spreads: { lateral: 0.0369 } },
    { share: 0.6, values: { lateral: 0.5808 }, spreads: { lateral: 0.0327 } },
    { share: 0.7, values: { lateral: 0.5877 }, spreads: { lateral: 0.0271 } },
    { share: 0.8, values: { lateral: 0.5912 }, spreads: { lateral: 0.0021 } },
    { share: 0.9, values: { lateral: 0.5593 }, spreads: { lateral: 0.0167 } },
  ],
};
