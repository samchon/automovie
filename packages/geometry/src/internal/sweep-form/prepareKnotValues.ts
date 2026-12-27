import { interpolateMonotone } from "../monotone-cubic/interpolateMonotone";
import { readKnotShare } from "./readKnotShare";

/** Read values between knots on straight lines or on the cubic that stays between its neighbours. */
export function prepareKnotValues(
  knots: readonly number[],
  values: readonly number[],
  smooth: boolean,
): (at: number) => number {
  if (smooth)
    return interpolateMonotone({ knots: [...knots], values: [...values] });
  return (at: number): number => {
    const [k, share] = readKnotShare(knots, at);
    const own: number = values[k]!;
    return share === 0 ? own : own + (values[k + 1]! - own) * share;
  };
}
