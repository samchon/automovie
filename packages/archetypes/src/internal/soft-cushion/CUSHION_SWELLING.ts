import type { ICushionSwelling } from "./ICushionSwelling";

/** One estimated swelling of a stuffed cover; no cushion was measured for it. */
export const CUSHION_SWELLING: ICushionSwelling = {
  rows: [
    { at: 0, rise: 1 },
    { at: 0.3, rise: 0.95 },
    { at: 0.55, rise: 0.82 },
    { at: 0.75, rise: 0.62 },
    { at: 0.88, rise: 0.41 },
    { at: 0.96, rise: 0.2 },
    { at: 1, rise: 0 },
  ],
  side: 0.06,
};
