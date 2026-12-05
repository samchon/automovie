import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The ear's side outline, lobule 0 to top 1. */
export const HUMAN_REFERENCE_OUTLINES_EAR: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_ear_outline",
  normalization:
    "share of the ear's height; anterior and posterior rim forward of the ear's mean per ear breadth",
  consumers: "retained estimate; no current production reader",
  columns: ["anterior", "posterior"],
  rows: [
    {
      share: 0,
      values: { anterior: 0.507, posterior: 0.381 },
      spreads: { anterior: 0.229, posterior: 0.222 },
    },
    {
      share: 0.1,
      values: { posterior: 0.119 },
      spreads: { posterior: 0.181 },
    },
    {
      share: 0.2,
      values: { anterior: 0.409, posterior: 0.023 },
      spreads: { anterior: 0.235, posterior: 0.134 },
    },
    {
      share: 0.3,
      values: { anterior: 0.231, posterior: -0.188 },
      spreads: { anterior: 0.236, posterior: 0.17 },
    },
    {
      share: 0.4,
      values: { anterior: 0.168, posterior: -0.253 },
      spreads: { anterior: 0.241, posterior: 0.147 },
    },
    {
      share: 0.5,
      values: { anterior: 0.105, posterior: -0.304 },
      spreads: { anterior: 0.129, posterior: 0.095 },
    },
    {
      share: 0.6,
      values: { anterior: 0.162, posterior: -0.334 },
      spreads: { anterior: 0.095, posterior: 0.111 },
    },
    {
      share: 0.7,
      values: { anterior: 0.154, posterior: -0.329 },
      spreads: { anterior: 0.104, posterior: 0.108 },
    },
    {
      share: 0.8,
      values: { anterior: 0.143, posterior: -0.282 },
      spreads: { anterior: 0.063, posterior: 0.093 },
    },
    {
      share: 0.9,
      values: { anterior: 0.43, posterior: -0.15 },
      spreads: { anterior: 0.158, posterior: 0.1 },
    },
    {
      share: 1,
      values: { anterior: 0.249, posterior: 0.127 },
      spreads: { anterior: 0.145, posterior: 0.113 },
    },
  ],
};
