import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/**
 * The breast's profile about the bust point, -1 down or medial to 1 up or
 * lateral.
 */
export const HUMAN_REFERENCE_OUTLINES_BREAST: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_masses",
  normalization:
    "share of 0.1 stature (vertical) or a quarter section breadth (horizontal) about the bust point; setback behind the point per stature, women",
  consumers: "retained profile estimate; no current production reader",
  columns: ["vertical", "horizontal"],
  rows: [
    {
      share: -1,
      values: { horizontal: 0.0123 },
      spreads: { horizontal: 0.0048 },
    },
    {
      share: -0.75,
      values: { horizontal: 0.0145 },
      spreads: { horizontal: 0.0053 },
    },
    {
      share: -0.5,
      values: { horizontal: 0.0061 },
      spreads: { horizontal: 0.0015 },
    },
    {
      share: -0.25,
      values: { horizontal: 0.0011 },
      spreads: { horizontal: 0.0006 },
    },
    {
      share: 0,
      values: { vertical: 0, horizontal: 0 },
      spreads: { vertical: 0, horizontal: 0 },
    },
    {
      share: 0.25,
      values: { horizontal: 0.0017 },
      spreads: { horizontal: 0.0004 },
    },
    {
      share: 0.5,
      values: { horizontal: 0.007 },
      spreads: { horizontal: 0.0004 },
    },
    {
      share: 0.75,
      values: { vertical: 0.048, horizontal: 0.0175 },
      spreads: { vertical: 0.0059, horizontal: 0.0008 },
    },
    {
      share: 1,
      values: { vertical: 0.0892, horizontal: 0.0665 },
      spreads: { vertical: 0.0391, horizontal: 0.0017 },
    },
  ],
};
