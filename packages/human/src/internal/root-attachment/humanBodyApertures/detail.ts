import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanBodyApertures, IAutoMovieLoftChain } from "@automovie/interface";

import { split } from "./split";

export function detail(
  boxes: IAutoMovieHumanBodyApertures.DetailBoxes,
  target: IAutoMovieLoftChain,
  heights: readonly number[],
  phases: readonly number[],
): number[] {
  if (!boxes.length) return [...heights];
  function near(s: number): boolean {
    return AutoMovieEngineLoftChain.ring(target, s, phases).some(
      (p: [number, number, number]): boolean =>
        boxes.some(
          ([lo, hi]: [
            [number, number, number],
            [number, number, number],
          ]): boolean =>
            p[0] >= lo[0] &&
            p[0] <= hi[0] &&
            p[1] >= lo[1] &&
            p[1] <= hi[1] &&
            p[2] >= lo[2] &&
            p[2] <= hi[2],
        ),
    );
  }
  return split(heights, near);
}
