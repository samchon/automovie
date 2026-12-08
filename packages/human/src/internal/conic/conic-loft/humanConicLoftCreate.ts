import { AutoMovieEngineViewLoft } from "@automovie/engine";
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
  return AutoMovieEngineViewLoft.create(humanConicLoftPart(family, stations));
}
