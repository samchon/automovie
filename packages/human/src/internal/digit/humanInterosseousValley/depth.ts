import type { IAutoMovieHumanInterosseousValley } from "@automovie/interface";
import { AutoMovieHumanHandWindow } from "../../../generation/AutoMovieHumanHandWindow";

import { DEPTH_SHARE } from "./DEPTH_SHARE";

export function depth(
  input: IAutoMovieHumanInterosseousValley.IInput,
  b: number,
  along: number,
): number {
  const mid: number = (input.towardThumb + input.towardLittleFinger) / 2;
  const half: number =
    Math.abs(input.towardThumb - input.towardLittleFinger) / 2;
  const ramp: number = Math.min(1, Math.max(0, along));
  return (
    DEPTH_SHARE *
    input.radius *
    ramp *
    ramp *
    (3 - 2 * ramp) *
    AutoMovieHumanHandWindow.bump((b - mid) / half).value
  );
}
