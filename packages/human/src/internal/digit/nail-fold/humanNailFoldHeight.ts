import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { HUMAN_NAIL_FOLD_BAND } from "./HUMAN_NAIL_FOLD_BAND";
import { HUMAN_NAIL_FOLD_HEIGHT_SHARE } from "./HUMAN_NAIL_FOLD_HEIGHT_SHARE";

/**
 * The fold's height over the dorsal skin at a plate chart point, mm.
 *
 * @param size The plate's dimensions.
 * @param u Along the plate, 0 at the root and 1 at the free edge; the fold continues past 1 and fades.
 * @param v Across the plate, -1 to 1 over the plate itself.
 */
export function humanNailFoldHeight(
  size: IAutoMovieHumanNailPlate.ISize,
  u: number,
  v: number,
): number {
  const behind: number = size.length * Math.max(0, -u);
  const beside: number = (size.width / 2) * Math.max(0, Math.abs(v) - 1);
  const d: number = Math.hypot(behind, beside);
  if (d <= 0 || d >= HUMAN_NAIL_FOLD_BAND) return 0;

  // Past the free edge the sides' fold fades out along the line.
  const fade: number =
    u <= 1
      ? 1
      : humanHandWindowBump(((u - 1) * size.length) / HUMAN_NAIL_FOLD_BAND).value;
  return (
    HUMAN_NAIL_FOLD_HEIGHT_SHARE *
    size.width *
    humanHandWindowBump((d - HUMAN_NAIL_FOLD_BAND / 2) / (HUMAN_NAIL_FOLD_BAND / 2)).value *
    fade
  );
}
