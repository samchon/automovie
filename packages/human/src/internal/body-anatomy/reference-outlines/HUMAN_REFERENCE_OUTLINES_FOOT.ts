import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The foot's outline along its axis, heel 0 to toe 1. */
export const HUMAN_REFERENCE_OUTLINES_FOOT: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_foot_outline",
  normalization:
    "heel/toe selected by body-X extrema; shares of their planar Euclidean span; lateral/medial maxima and highest/lowest section in an along-axis +/-4 mm band, per that span",
  consumers:
    "foot/AutoMovieHumanFootInterim.define (host, attachments and retained supports); FootBreadth reads the actual group source to own its public-breadth scale",
  columns: ["lateral", "medial", "dorsum", "plantar"],
  rows: [
    {
      share: 0,
      values: {
        lateral: 0.0434,
        medial: 0.0477,
        dorsum: 0.1296,
        plantar: 0.0776,
      },
      spreads: {
        lateral: 0.0088,
        medial: 0.013,
        dorsum: 0.0297,
        plantar: 0.0347,
      },
    },
    {
      share: 0.05,
      values: {
        lateral: 0.0897,
        medial: 0.0888,
        dorsum: 0.4062,
        plantar: 0.016,
      },
      spreads: {
        lateral: 0.0249,
        medial: 0.0083,
        dorsum: 0.044,
        plantar: 0.0336,
      },
    },
    {
      share: 0.1,
      values: {
        lateral: 0.1143,
        medial: 0.104,
        dorsum: 0.4149,
        plantar: -0.0009,
      },
      spreads: {
        lateral: 0.0221,
        medial: 0.0069,
        dorsum: 0.0492,
        plantar: 0.0005,
      },
    },
    {
      share: 0.15,
      values: {
        lateral: 0.1293,
        medial: 0.1087,
        dorsum: 0.4149,
        plantar: -0.0011,
      },
      spreads: {
        lateral: 0.0146,
        medial: 0.0053,
        dorsum: 0.0492,
        plantar: 0.0003,
      },
    },
    {
      share: 0.2,
      values: {
        lateral: 0.1428,
        medial: 0.1249,
        dorsum: 0.4149,
        plantar: -0.0012,
      },
      spreads: {
        lateral: 0.0157,
        medial: 0.0111,
        dorsum: 0.0492,
        plantar: 0.0004,
      },
    },
    {
      share: 0.25,
      values: {
        lateral: 0.1481,
        medial: 0.1367,
        dorsum: 0.4149,
        plantar: -0.0008,
      },
      spreads: {
        lateral: 0.0151,
        medial: 0.0097,
        dorsum: 0.0492,
        plantar: 0.0004,
      },
    },
    {
      share: 0.3,
      values: {
        lateral: 0.1579,
        medial: 0.1341,
        dorsum: 0.4149,
        plantar: -0.0008,
      },
      spreads: {
        lateral: 0.025,
        medial: 0.0101,
        dorsum: 0.0492,
        plantar: 0.0005,
      },
    },
    {
      share: 0.35,
      values: {
        lateral: 0.1796,
        medial: 0.1246,
        dorsum: 0.4149,
        plantar: -0.0005,
      },
      spreads: {
        lateral: 0.0208,
        medial: 0.0114,
        dorsum: 0.0492,
        plantar: 0.0009,
      },
    },
    {
      share: 0.4,
      values: {
        lateral: 0.1921,
        medial: 0.1138,
        dorsum: 0.3924,
        plantar: -0.0002,
      },
      spreads: {
        lateral: 0.0348,
        medial: 0.0141,
        dorsum: 0.0346,
        plantar: 0.0006,
      },
    },
    {
      share: 0.45,
      values: {
        lateral: 0.2143,
        medial: 0.1072,
        dorsum: 0.2899,
        plantar: 0.0001,
      },
      spreads: {
        lateral: 0.024,
        medial: 0.0136,
        dorsum: 0.0167,
        plantar: 0.0006,
      },
    },
    {
      share: 0.5,
      values: {
        lateral: 0.2304,
        medial: 0.097,
        dorsum: 0.2536,
        plantar: -0.0001,
      },
      spreads: {
        lateral: 0.0248,
        medial: 0.0246,
        dorsum: 0.02,
        plantar: 0.0006,
      },
    },
    {
      share: 0.55,
      values: {
        lateral: 0.2449,
        medial: 0.0985,
        dorsum: 0.1799,
        plantar: -0.0006,
      },
      spreads: {
        lateral: 0.028,
        medial: 0.0168,
        dorsum: 0.0355,
        plantar: 0.001,
      },
    },
    {
      share: 0.6,
      values: {
        lateral: 0.2551,
        medial: 0.0921,
        dorsum: 0.1755,
        plantar: -0.0006,
      },
      spreads: {
        lateral: 0.0208,
        medial: 0.0163,
        dorsum: 0.0312,
        plantar: 0.001,
      },
    },
    {
      share: 0.65,
      values: {
        lateral: 0.2583,
        medial: 0.0858,
        dorsum: 0.1669,
        plantar: -0.0018,
      },
      spreads: {
        lateral: 0.0189,
        medial: 0.0196,
        dorsum: 0.0315,
        plantar: 0.0024,
      },
    },
    {
      share: 0.7,
      values: {
        lateral: 0.262,
        medial: 0.0929,
        dorsum: 0.1477,
        plantar: -0.0007,
      },
      spreads: {
        lateral: 0.022,
        medial: 0.0125,
        dorsum: 0.0327,
        plantar: 0.0014,
      },
    },
    {
      share: 0.75,
      values: {
        lateral: 0.2662,
        medial: 0.0797,
        dorsum: 0.114,
        plantar: -0.0001,
      },
      spreads: {
        lateral: 0.0202,
        medial: 0.0216,
        dorsum: 0.0424,
        plantar: 0.0017,
      },
    },
    {
      share: 0.8,
      values: {
        lateral: 0.2571,
        medial: 0.074,
        dorsum: 0.1051,
        plantar: 0.0003,
      },
      spreads: {
        lateral: 0.0187,
        medial: 0.0105,
        dorsum: 0.035,
        plantar: 0.0026,
      },
    },
    {
      share: 0.85,
      values: {
        lateral: 0.2318,
        medial: 0.0603,
        dorsum: 0.0742,
        plantar: -0.0001,
      },
      spreads: {
        lateral: 0.0159,
        medial: 0.008,
        dorsum: 0.0343,
        plantar: 0.0043,
      },
    },
    {
      share: 0.9,
      values: {
        lateral: 0.2088,
        medial: 0.0519,
        dorsum: 0.0742,
        plantar: 0.0013,
      },
      spreads: {
        lateral: 0.0205,
        medial: 0.0112,
        dorsum: 0.0343,
        plantar: 0.0017,
      },
    },
    {
      share: 0.95,
      values: {
        lateral: 0.1665,
        medial: 0.0438,
        dorsum: 0.0424,
        plantar: 0.0017,
      },
      spreads: {
        lateral: 0.0203,
        medial: 0.0132,
        dorsum: 0.0349,
        plantar: 0.0024,
      },
    },
    {
      share: 1,
      values: {
        lateral: 0.0839,
        medial: 0.018,
        dorsum: 0.0507,
        plantar: 0.0216,
      },
      spreads: {
        lateral: 0.0415,
        medial: 0.0116,
        dorsum: 0.0341,
        plantar: 0.0179,
      },
    },
  ],
};
