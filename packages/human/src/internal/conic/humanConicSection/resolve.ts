import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { prepare } from "./prepare";

export function resolve(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
): IAutoMovieHumanConicSection.IChain {
  return prepare(layout)(values);
}
