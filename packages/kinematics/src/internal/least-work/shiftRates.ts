import type { IFrameRates } from "./IFrameRates";
import { PRODUCT_WAYS } from "./PRODUCT_WAYS";
import { multiplyVariation } from "./multiplyVariation";

/** Shift along the frame's axes by a fixed distance or a row of length and rate bounds. */
export function shiftRates(
  { place, turn }: IFrameRates,
  way: Float64Array | number,
): IFrameRates {
  let added: Float64Array;
  if (typeof way !== "number") added = multiplyVariation(turn, way);
  else if (!ArrayBuffer.isView(turn)) {
    // A proxy can observe every indexed read of the full product.
    added = multiplyVariation(turn, Float64Array.of(way, 0, 0, 0, 0));
  } else {
    added = new Float64Array(PRODUCT_WAYS.length);
    if (turn[0] === 1 && turn[1] === 0 && turn[2] === 0 && turn[3] === 0 && turn[4] === 0) {
      if (way !== 0) added[0] = way;
    } else {
      // Only the diagonal survives. Start at positive zero even when the product underflows.
      for (let order: number = 0; order < added.length; ++order) {
        const rate: number = turn[order]!;
        if (rate !== 0 && way !== 0)
          added[order] = 0 + PRODUCT_WAYS[order]![order]! * rate * way;
      }
    }
  }
  return {
    place: place.map(
      (value: number, order: number): number => value + added[order]!,
    ),
    turn,
  };
}
