import type {
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fittedSinusoid } from "../../swivel-arcs/fittedSinusoid";
import { dot } from "../../vectors/vector3";
import type { IAlong } from "./IAlong";

/**
 * Prepare the sinusoid of a direction's component along one axis.
 *
 * The component is taken in the rest's sense and fitted to its samples at 0,
 * 90 and 180 degrees.
 */
export function prepareAlong(sense: 1 | -1, axis: IAutoMovieVector3): IAlong {
  return (
    zero: IAutoMovieVector3,
    quarter: IAutoMovieVector3,
    half: IAutoMovieVector3,
  ): IAutoMovieSwivelArcs.ISinusoid =>
    fittedSinusoid(
      sense * dot(zero, axis),
      sense * dot(quarter, axis),
      sense * dot(half, axis),
    );
}
