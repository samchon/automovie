import type { IAutoMovieHumanDigitTipCap } from "@automovie/interface";

/**
 * Arc length where the cap starts; one millimetre before the apex when the
 * radius never reaches the distance left.
 *
 * @param input The cap's inputs.
 */
export function humanDigitTipCapStart(
  input: IAutoMovieHumanDigitTipCap.IInput,
): number {
  for (let s: number = input.from + 1; s < input.length; s += STEP)
    if (input.radius(s) >= input.length - s) return s;
  return input.length - 1;
}

/**
 * Station step of the search, mm.
 */
const STEP: number = 0.05;
