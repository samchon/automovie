import { AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieHumanConicSection, IAutoMovieViewChain } from "@automovie/interface";

import { resolve } from "./resolve";

export function chain(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieViewChain.ISection {
  return AutoMovieEngineViewChain.of(resolve(values, layout).input);
}
