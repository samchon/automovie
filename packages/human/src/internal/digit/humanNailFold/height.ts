import type { IAutoMovieHumanNailPlate } from "@automovie/interface";
import { AutoMovieHumanHandWindow } from "../../../generation/AutoMovieHumanHandWindow";

import { BAND } from "./BAND";
import { HEIGHT_SHARE } from "./HEIGHT_SHARE";

export function height(
  size: IAutoMovieHumanNailPlate.ISize,
  u: number,
  v: number,
): number {
  const behind: number = size.length * Math.max(0, -u);
  const beside: number = (size.width / 2) * Math.max(0, Math.abs(v) - 1);
  const d: number = Math.hypot(behind, beside);
  if (d <= 0 || d >= BAND) return 0;

  // Past the free edge the sides' fold fades out along the line.
  const fade: number =
    u <= 1
      ? 1
      : AutoMovieHumanHandWindow.bump(((u - 1) * size.length) / BAND).value;
  return (
    HEIGHT_SHARE *
    size.width *
    AutoMovieHumanHandWindow.bump((d - BAND / 2) / (BAND / 2)).value *
    fade
  );
}
