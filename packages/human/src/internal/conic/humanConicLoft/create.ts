import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieViewLoft } from "@automovie/interface";

import { part } from "./part";

export function create(
  family: IAutoMovieHumanConicLoft.IFamily,
  stations: number[],
): IAutoMovieViewLoft.IResult {
  return AutoMovieEngineViewLoft.create(part(family, stations));
}
