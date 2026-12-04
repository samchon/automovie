import type { IAutoMovieHumanConicLoft, IAutoMovieViewPart } from "@automovie/interface";

import { part } from "./part";

export function source(
  family: IAutoMovieHumanConicLoft.IFamily,
  requested: number[] = family.knots,
): IAutoMovieViewPart {
  return family.native === undefined
    ? part({ ...family, turn: undefined }, requested)
    : family.native.source(family);
}
