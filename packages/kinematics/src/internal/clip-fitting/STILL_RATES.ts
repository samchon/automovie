import type { IFrameRates } from "../least-work/IFrameRates";

/** The bounds of a frame that stands in the origin. */
export const STILL_RATES: IFrameRates = {
  place: new Float64Array(5),
  turn: Float64Array.of(1, 0, 0, 0, 0),
};
