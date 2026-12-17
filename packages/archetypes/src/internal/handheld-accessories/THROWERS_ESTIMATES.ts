import type { IThrowersEstimates } from "./IThrowersEstimates";

/**
 * The finger loop's size and the knot's, metres, and an atlatl's thickness,
 * metres: estimates, no source read giving them (searched: Finney 2005, Skov
 * 2013, Carter 1933, Kidder and Guernsey 1919, Museums Victoria;
 * records-sling-atlatl.md).
 */
export const THROWERS_ESTIMATES: Readonly<IThrowersEstimates> = {
  loop: 0.025,
  knot: 0.015,
  thickness: 0.012,
};
