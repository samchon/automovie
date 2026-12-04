import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { prepareInside } from "./prepareInside";

export function inside(
  loop: IAutoMovieHumanBodyRoots.InsideLoop,
  s: number,
  t: number,
): boolean {
  return prepareInside(loop)(s, t);
}
