import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { dot } from "./dot";
import { scale } from "./scale";

export function arc(
  d1: readonly number[],
  d2: readonly number[],
): IAutoMovieHumanSeamConstruction.ArcResult {
  const speed: number = Math.hypot(...d1) || 1;
  const T: number[] = scale(d1, 1 / speed);
  const along: number = dot(d2, T) / speed;
  return [
    T,
    scale(
      d2.map((v: number, k: number): number => v + T[k]! * (-along * speed)),
      1 / (speed * speed),
    ),
  ];
}
