import type { IFrameRates } from "./IFrameRates";
import { multiplyVariation } from "./multiplyVariation";

/** Go on from a frame by a way in its own axes, whose length and rates are bounded. */
export function shiftRates(
  { place, turn }: IFrameRates,
  way: Float64Array,
): IFrameRates {
  const added: Float64Array = multiplyVariation(turn, way);
  return {
    place: place.map(
      (value: number, order: number): number => value + added[order]!,
    ),
    turn,
  };
}
