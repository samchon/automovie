import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type { IAutoMovieHumanNeckConstruction, IAutoMovieHumanNeckSource, IAutoMovieViewPart } from "@automovie/interface";

import { define } from "./define";

export function generate(
  mass: IAutoMovieViewPart,
  placement: IAutoMovieHumanNeckSource.IOutput,
): IAutoMovieHumanNeckConstruction.IOutput {
  const part: IAutoMovieViewPart = define(mass, placement);
  return { part, loft: AutoMovieEngineViewLoft.create(part) };
}
