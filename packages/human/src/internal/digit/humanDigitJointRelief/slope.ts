import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";
import { AutoMovieHumanHandWindow } from "../../../generation/AutoMovieHumanHandWindow";

import { SHARE } from "./SHARE";

export function slope(
  input: IAutoMovieHumanDigitJointRelief.IInput,
  s: number,
): number {
  return (
    (SHARE *
      input.radius *
      AutoMovieHumanHandWindow.bump((s - input.at) / input.half).slope) /
    input.half
  );
}
