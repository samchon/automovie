import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarSide } from "./planarSide";

export function segmentsCross(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  d: IAutoMovieVector2,
): boolean {
  const first: number = planarSide(c, d, a);
  const second: number = planarSide(c, d, b);
  const third: number = planarSide(a, b, c);
  const fourth: number = planarSide(a, b, d);
  return (
    first !== 0 &&
    second !== 0 &&
    third !== 0 &&
    fourth !== 0 &&
    first !== second &&
    third !== fourth
  );
}
