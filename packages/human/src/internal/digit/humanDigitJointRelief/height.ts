import type { IAutoMovieHumanDigitJointRelief } from "@automovie/interface";
import { AutoMovieHumanHandWindow } from "../../../generation/AutoMovieHumanHandWindow";

import { SHARE } from "./SHARE";

export function height(
  input: IAutoMovieHumanDigitJointRelief.IInput,
  s: number,
): number {
  return (
    SHARE *
    input.radius *
    AutoMovieHumanHandWindow.bump((s - input.at) / input.half).value
  );
}
