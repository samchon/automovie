import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The head mass's outline along its height. */
export const HUMAN_REFERENCE_OUTLINES_HEAD: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_head_outline",
  normalization:
    "share of menton to vertex; P and B forward of the skull's centre per head length; L per half head breadth; shoulders 0 chord to 1 box",
  consumers: "retained estimate; no current production reader",
  columns: ["P", "B", "L", "shoulderFront", "shoulderBack"],
  rows: [
    {
      share: 0,
      values: { L: 0.7141, shoulderFront: 0.269, shoulderBack: 0.442 },
      spreads: { L: 0.0379, shoulderFront: 0.109, shoulderBack: 0.018 },
    },
    {
      share: 0.05,
      values: {
        P: 0.4718,
        B: -0.4037,
        L: 0.7215,
        shoulderFront: 0.363,
        shoulderBack: 0.409,
      },
      spreads: {
        P: 0.0182,
        B: 0.0546,
        L: 0.042,
        shoulderFront: 0.056,
        shoulderBack: 0.042,
      },
    },
    {
      share: 0.1,
      values: {
        B: -0.4008,
        L: 0.7497,
        shoulderFront: 0.38,
        shoulderBack: 0.404,
      },
      spreads: {
        B: 0.0574,
        L: 0.0648,
        shoulderFront: 0.035,
        shoulderBack: 0.062,
      },
    },
    {
      share: 0.15,
      values: {
        P: 0.4972,
        B: -0.3994,
        L: 0.8155,
        shoulderFront: 0.357,
        shoulderBack: 0.42,
      },
      spreads: {
        P: 0.0268,
        B: 0.0591,
        L: 0.0648,
        shoulderFront: 0.045,
        shoulderBack: 0.04,
      },
    },
    {
      share: 0.2,
      values: {
        P: 0.5093,
        B: -0.4044,
        L: 0.8644,
        shoulderFront: 0.36,
        shoulderBack: 0.399,
      },
      spreads: {
        P: 0.0219,
        B: 0.0546,
        L: 0.0642,
        shoulderFront: 0.037,
        shoulderBack: 0.046,
      },
    },
    {
      share: 0.25,
      values: {
        P: 0.5325,
        B: -0.4123,
        L: 0.9136,
        shoulderFront: 0.364,
        shoulderBack: 0.384,
      },
      spreads: {
        P: 0.0222,
        B: 0.0493,
        L: 0.0822,
        shoulderFront: 0.068,
        shoulderBack: 0.06,
      },
    },
    {
      share: 0.3,
      values: {
        P: 0.5579,
        B: -0.4276,
        L: 1.0705,
        shoulderFront: 0.363,
        shoulderBack: 0.245,
      },
      spreads: {
        P: 0.0344,
        B: 0.0429,
        L: 0.0465,
        shoulderFront: 0.085,
        shoulderBack: 0.017,
      },
    },
    {
      share: 0.35,
      values: {
        P: 0.5855,
        L: 1.1103,
        shoulderFront: 0.349,
        shoulderBack: 0.236,
      },
      spreads: {
        P: 0.0108,
        L: 0.0402,
        shoulderFront: 0.055,
        shoulderBack: 0.023,
      },
    },
    {
      share: 0.45,
      values: {
        P: 0.5379,
        B: -0.4897,
        L: 1.1704,
        shoulderFront: 0.375,
        shoulderBack: 0.229,
      },
      spreads: {
        P: 0.0087,
        B: 0.0105,
        L: 0.0386,
        shoulderFront: 0.064,
        shoulderBack: 0.018,
      },
    },
    {
      share: 0.5,
      values: {
        P: 0.5021,
        B: -0.5021,
        L: 1.1736,
        shoulderFront: 0.391,
        shoulderBack: 0.233,
      },
      spreads: {
        P: 0.0068,
        B: 0.0068,
        L: 0.0348,
        shoulderFront: 0.051,
        shoulderBack: 0.024,
      },
    },
    {
      share: 0.55,
      values: {
        P: 0.4774,
        B: -0.5045,
        L: 1.1596,
        shoulderFront: 0.434,
        shoulderBack: 0.26,
      },
      spreads: {
        P: 0.0023,
        B: 0.01,
        L: 0.0337,
        shoulderFront: 0.033,
        shoulderBack: 0.03,
      },
    },
    {
      share: 0.6,
      values: {
        P: 0.4824,
        B: -0.5014,
        L: 1.0118,
        shoulderFront: 0.501,
        shoulderBack: 0.399,
      },
      spreads: {
        P: 0.0018,
        B: 0.0116,
        L: 0.0272,
        shoulderFront: 0.059,
        shoulderBack: 0.026,
      },
    },
    {
      share: 0.65,
      values: {
        P: 0.4755,
        B: -0.4993,
        L: 0.979,
        shoulderFront: 0.457,
        shoulderBack: 0.417,
      },
      spreads: {
        P: 0.0121,
        B: 0.0091,
        L: 0.0392,
        shoulderFront: 0.023,
        shoulderBack: 0.033,
      },
    },
    {
      share: 0.7,
      values: {
        B: -0.4825,
        L: 0.9666,
        shoulderFront: 0.435,
        shoulderBack: 0.425,
      },
      spreads: {
        B: 0.0078,
        L: 0.0408,
        shoulderFront: 0.032,
        shoulderBack: 0.012,
      },
    },
    {
      share: 0.75,
      values: { L: 0.9398, shoulderFront: 0.426, shoulderBack: 0.431 },
      spreads: { L: 0.0458, shoulderFront: 0.024, shoulderBack: 0.016 },
    },
    {
      share: 0.8,
      values: {
        P: 0.407,
        B: -0.4472,
        L: 0.8527,
        shoulderFront: 0.411,
        shoulderBack: 0.434,
      },
      spreads: {
        P: 0.0102,
        B: 0.0014,
        L: 0.046,
        shoulderFront: 0.024,
        shoulderBack: 0.034,
      },
    },
    {
      share: 0.85,
      values: { L: 0.7898, shoulderFront: 0.408, shoulderBack: 0.431 },
      spreads: { L: 0.0576, shoulderFront: 0.01, shoulderBack: 0.018 },
    },
    {
      share: 0.9,
      values: {
        B: -0.3754,
        L: 0.6855,
        shoulderFront: 0.39,
        shoulderBack: 0.45,
      },
      spreads: {
        B: 0.0177,
        L: 0.07,
        shoulderFront: 0.013,
        shoulderBack: 0.018,
      },
    },
    {
      share: 0.95,
      values: {
        B: -0.313,
        L: 0.5315,
        shoulderFront: 0.412,
        shoulderBack: 0.43,
      },
      spreads: {
        B: 0.026,
        L: 0.09,
        shoulderFront: 0.029,
        shoulderBack: 0.024,
      },
    },
    {
      share: 1,
      values: { P: 0.0132, B: -0.1233, L: 0.1333 },
      spreads: { P: 0.0682, B: 0.081, L: 0.1348 },
    },
  ],
};
