import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveOfKeys } from "../motion-addition/curveOfKeys";
import type { IMeasureBound } from "./IMeasureBound";
import { boundNumber } from "./boundNumber";
import { cubicFrom } from "./cubicFrom";

/**
 * A bound that goes through given values as cubics and keeps its value outside of its keys.
 *
 * It is not a number where no key ever comes.
 */
export function boundKeys(
  keys: Parameters<typeof curveOfKeys>[0],
  pace?: "scalar" | "keyed",
): IMeasureBound {
  const curve: IAutoMovieStagedCurve | number | null = curveOfKeys(keys, pace);
  return curve === null || typeof curve === "number"
    ? boundNumber(curve ?? Number.NaN)
    : { cuts: [...curve.times], from: (second) => cubicFrom(curve, 0, second) };
}
