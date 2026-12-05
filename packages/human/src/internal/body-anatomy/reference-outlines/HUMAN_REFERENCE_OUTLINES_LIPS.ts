import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/** The lips' front-view half width, subnasale 0 to the lower lip's foot 1. */
export const HUMAN_REFERENCE_OUTLINES_LIPS: IAutoMovieHumanReferenceOutlineTypes.ITable = {
  reading: "test_human_estimate_face_detail",
  normalization:
    "share of subnasale to a quarter face height under the stomion; half width per half mouth width",
  consumers: "retained estimate; no current production reader",
  columns: ["halfWidth"],
  rows: [
    { share: 0, values: { halfWidth: 0.496 }, spreads: { halfWidth: 0.13 } },
    {
      share: 0.1,
      values: { halfWidth: 0.495 },
      spreads: { halfWidth: 0.134 },
    },
    {
      share: 0.2,
      values: { halfWidth: 0.48 },
      spreads: { halfWidth: 0.184 },
    },
    {
      share: 0.4,
      values: { halfWidth: 0.577 },
      spreads: { halfWidth: 0.078 },
    },
    {
      share: 0.5,
      values: { halfWidth: 0.637 },
      spreads: { halfWidth: 0.104 },
    },
    { share: 0.6, values: { halfWidth: 0.6 }, spreads: { halfWidth: 0.153 } },
    {
      share: 0.7,
      values: { halfWidth: 0.602 },
      spreads: { halfWidth: 0.212 },
    },
    {
      share: 0.8,
      values: { halfWidth: 0.662 },
      spreads: { halfWidth: 0.166 },
    },
  ],
};
