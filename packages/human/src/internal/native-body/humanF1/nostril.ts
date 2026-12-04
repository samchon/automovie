import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanF1 } from "@automovie/interface";

import { assemble } from "./assemble";

export function nostril(
  placed: IAutoMovieHumanF1.IAssembly = assemble(),
): IAutoMovieConstructionPortLoop {
  return placed.roots.nose;
}
