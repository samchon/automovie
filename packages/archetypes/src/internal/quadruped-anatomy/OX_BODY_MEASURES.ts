import type { IOxBodyMeasures } from "./IOxBodyMeasures";

/**
 * Bhagat 2022 Table 2, 2614 working Kathani bullocks; means in metres, mass
 * absent.
 */
export const OX_BODY_MEASURES: Readonly<IOxBodyMeasures> = {
  withers: 1.1932,
  girth: 1.5061,
  body: 1.229,
  head: 0.4292,
  headWidth: 0.1693,
  tail: 0.9595,
  ear: 0.1903,
  horn: 0.1757,
};
