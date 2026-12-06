import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The gluteal mass's profile about the buttock point, as the breast's. */
export const HUMAN_REFERENCE_OUTLINES_GLUTEAL: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_masses",
  normalization:
    "as BREAST, about the buttock's most posterior point, women and men apart",
  consumers: "retained profile estimate; no current production reader",
  columns: [
    "femaleVertical",
    "femaleHorizontal",
    "maleVertical",
    "maleHorizontal",
  ],
  rows: [
    {
      share: -1,
      values: { femaleHorizontal: 0.0012 },
      spreads: { femaleHorizontal: 0.0001 },
    },
    {
      share: -0.75,
      values: { femaleHorizontal: 0.0064, maleHorizontal: 0.003 },
      spreads: { femaleHorizontal: 0.0001, maleHorizontal: 0.0016 },
    },
    {
      share: -0.5,
      values: { femaleHorizontal: 0.008, maleHorizontal: 0.0063 },
      spreads: { femaleHorizontal: 0.0002, maleHorizontal: 0.0019 },
    },
    {
      share: -0.25,
      values: {
        femaleHorizontal: 0.0019,
        maleVertical: 0.0037,
        maleHorizontal: 0.0013,
      },
      spreads: {
        femaleHorizontal: 0.0001,
        maleVertical: 0.0009,
        maleHorizontal: 0.0005,
      },
    },
    {
      share: 0,
      values: {
        femaleVertical: 0,
        femaleHorizontal: 0,
        maleVertical: 0,
        maleHorizontal: 0,
      },
      spreads: {
        femaleVertical: 0,
        femaleHorizontal: 0,
        maleVertical: 0,
        maleHorizontal: 0,
      },
    },
    {
      share: 0.25,
      values: {
        femaleVertical: 0.0028,
        femaleHorizontal: 0.0016,
        maleHorizontal: 0.0013,
      },
      spreads: {
        femaleVertical: 0,
        femaleHorizontal: 0.0001,
        maleHorizontal: 0.0006,
      },
    },
    {
      share: 0.5,
      values: { femaleHorizontal: 0.0063, maleHorizontal: 0.0052 },
      spreads: { femaleHorizontal: 0.0004, maleHorizontal: 0.0014 },
    },
    {
      share: 0.75,
      values: {
        femaleVertical: 0.0886,
        femaleHorizontal: 0.0146,
        maleVertical: 0.087,
        maleHorizontal: 0.0144,
      },
      spreads: {
        femaleVertical: 0.083,
        femaleHorizontal: 0.0006,
        maleVertical: 0.0757,
        maleHorizontal: 0.0025,
      },
    },
    {
      share: 1,
      values: {
        femaleVertical: 0.0367,
        femaleHorizontal: 0.0285,
        maleHorizontal: 0.03,
      },
      spreads: {
        femaleVertical: 0.0008,
        femaleHorizontal: 0.0016,
        maleHorizontal: 0.0091,
      },
    },
  ],
};
