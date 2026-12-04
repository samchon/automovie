import type { IAutoMovieHumanDigitTipCap } from "@automovie/interface";

export function start(input: IAutoMovieHumanDigitTipCap.IInput): number {
  for (let s: number = input.from + 1; s < input.length; s += STEP)
    if (input.radius(s) >= input.length - s) return s;
  return input.length - 1;
}

/*
 * Station step of the search, mm.
 */
const STEP: number = 0.05;
