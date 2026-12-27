import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { boundNumber } from "../motion-measuring/boundNumber";
import type { ISourceQuestion } from "./ISourceQuestion";

/** Share of the greatest bound that rounding may add up to: far above the last bit of a sum and far below what any limit states. */
const ROUNDING: number = 1 / AutoMovieGeometryMath.pow(2, 32);

/**
 * Ask whether a measure stays between two numbers.
 *
 * A limit is met by a motion that goes right along the end of its tolerance, so what rounding can
 * add there is let through.
 *
 * @param least Least value, or negative infinity.
 * @param most Greatest value, or infinity.
 */
export function askWithin(
  source: IMeasureSource,
  least: number,
  most: number,
  tolerance: number = 0,
  resolution: number = tolerance / 4,
): ISourceQuestion {
  const greatest: number = Math.max(
    0,
    ...[least, most].map((one) => Math.abs(one)).filter((one) => one < Infinity),
  );
  return {
    source,
    question: {
      least: least > -Infinity ? boundNumber(least) : null,
      most: most < Infinity ? boundNumber(most) : null,
      tolerance: tolerance + ROUNDING * (greatest > 0 ? greatest : 1),
    },
    resolution,
  };
}
