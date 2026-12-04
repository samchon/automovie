import type { IAutoMovieHumanDigitCrease } from "@automovie/interface";
import { AutoMovieHumanHandWindow } from "../../../generation/AutoMovieHumanHandWindow";

import { DEPTH_SHARE } from "./DEPTH_SHARE";
import { WIDTH_SHARE } from "./WIDTH_SHARE";

export function depth(
  input: IAutoMovieHumanDigitCrease.IInput,
  s: number,
): number {
  return (
    DEPTH_SHARE *
    input.palmar *
    AutoMovieHumanHandWindow.bump(
      (s - input.at) / (WIDTH_SHARE * input.radius),
    ).value
  );
}
