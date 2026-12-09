import type { IAutoMovieHumanNailPlate } from "@automovie/interface";

import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import type { IHumanNailFoldParams } from "./IHumanNailFoldParams";

/**
 * Evaluate the dorsal nail-fold relief height over the digit skin at plate
 * chart coordinates `(u, v)`, mm.
 *
 * Mathematical basis (`Derived` C2 horseshoe bump, `ESTIMATE` band/height params):
 * - Computes Euclidean distance outside the rectangular plate footprint
 *   `d(u, v) = hypot(L * max(0, -u), (W / 2) * max(0, |v| - 1))`.
 * - Returns `0` inside the plate (`d <= 0`) and outside the fold band
 *   (`d >= bandMm`), peaking midway at `d = bandMm / 2` with a C2 bump profile
 *   `(1 - r^2)^3` that meets both the plate margin and surrounding skin smoothly.
 * - Past the free edge (`u > 1`), fades the lateral fold smoothly to zero over
 *   axial distance `bandMm`.
 */
export function humanNailFoldHeightWithParams(
  size: IAutoMovieHumanNailPlate.ISize,
  u: number,
  v: number,
  params: IHumanNailFoldParams,
): number {
  if (size.length <= 0 || size.width <= 0)
    throw new Error("nail fold height requires positive plate length and width");
  if (params.bandMm <= 0)
    throw new Error("nail fold height requires positive bandMm");
  if (params.heightShare < 0)
    throw new Error("nail fold height requires non-negative heightShare");

  const behind: number = size.length * Math.max(0, -u);
  const beside: number = (size.width / 2) * Math.max(0, Math.abs(v) - 1);
  const d: number = Math.hypot(behind, beside);
  if (d <= 0 || d >= params.bandMm) return 0;

  const fade: number =
    u <= 1
      ? 1
      : humanHandWindowBump(((u - 1) * size.length) / params.bandMm).value;
  return (
    params.heightShare *
    size.width *
    humanHandWindowBump((d - params.bandMm / 2) / (params.bandMm / 2)).value *
    fade
  );
}
