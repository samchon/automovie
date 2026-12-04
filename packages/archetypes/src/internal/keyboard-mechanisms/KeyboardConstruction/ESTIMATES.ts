import "@automovie/engine";

import type { IEstimates } from "./IEstimates";

/**
 * The construction sizes, metres, which place no contact: `white`, a white
 * key's thickness under its cited top; `blackWidth`, a black key's width, the
 * 13.7 mm the search for the keyboard's sizes gave; `gap`, the gap between
 * neighbouring white keys; `cheek`, a side arm's width; `fallboard`, the
 * fallboard's thickness; each but `blackWidth` an estimate.
 */
export const ESTIMATES: Readonly<IEstimates> = {
  white: 0.02,
  blackWidth: 0.0137,
  gap: 0.001,
  cheek: 0.06,
  fallboard: 0.015,
};
