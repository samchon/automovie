import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "./IHumanConicLoftResolver";
import { humanConicLoftPart } from "./humanConicLoftPart";

/** Loft a family through the engine. */
export function humanConicLoftCreate(
  family: IAutoMovieHumanConicLoft.IFamily,
  stations: number[],
  resolver?: IHumanConicLoftResolver,
): IAutoMovieViewLoft.IResult {
  return AutoMovieGeometryViewLoft.create(
    humanConicLoftPart(family, stations, resolver),
  );
}
