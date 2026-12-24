import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFrameRates } from "./IFrameRates";
import { multiplyVariation } from "./multiplyVariation";

/** Each step rounds up by this much more than the few additions and products in it can lose. */
const ROUNDING: number = 1 + AutoMovieGeometryMath.pow(2, -40);

/**
 * Bound a frame as it is seen from another one, when both are bounded from the same place
 * and in the same axes.
 *
 * It has the turns of both after each other, and the difference of both places turned by
 * those of the other. The product rule bounds both.
 */
export function viewRates(
  other: IFrameRates,
  asked: IFrameRates,
): AutoMovieKinematicsFrameVariation.IVariation {
  const apart: Float64Array = asked.place.map(
    (value: number, order: number): number => value + other.place[order]!,
  );
  const rates = (row: Float64Array): Float64Array => row.slice(1).map(
    (value: number): number => value * ROUNDING,
  );
  return {
    place: rates(multiplyVariation(other.turn, apart)),
    axes: rates(multiplyVariation(other.turn, asked.turn)),
  };
}
