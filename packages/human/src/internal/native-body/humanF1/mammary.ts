import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanF1 } from "@automovie/interface";

import { assemble } from "./assemble";

export function mammary(
  side: 1 | -1,
  placed: IAutoMovieHumanF1.IAssembly = assemble(),
): IAutoMovieConstructionPortLoop {
  return side > 0 ? placed.roots.breast[0] : placed.roots.breast[1];
}
