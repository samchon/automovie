import { AutoMovieCoreViewLoft } from "@automovie/core";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { humanConicLoftPart } from "./humanConicLoftPart";

/** Loft a family through the engine. */
export function humanConicLoftCreate(
  family: IAutoMovieHumanConicLoft.IFamily,
  stations: number[],
): IAutoMovieViewLoft.IResult {
  return AutoMovieCoreViewLoft.create(humanConicLoftPart(family, stations));
}
