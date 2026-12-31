import type { IFrameRates } from "./IFrameRates";

/** Rates of a frame that stands still, at a distance from the origin in metres. */
export function standRates(distance: number): IFrameRates {
  return {
    place: Float64Array.of(distance, 0, 0, 0, 0),
    turn: Float64Array.of(1, 0, 0, 0, 0),
  };
}
