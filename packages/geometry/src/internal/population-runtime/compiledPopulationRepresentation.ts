import type { IAutoMovieCompiledPopulationRepresentation } from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { preparePopulationRepresentation } from "./preparePopulationRepresentation";

/**
 * Bind a population's levels to their models and find the radius they are drawn
 * within: the one the caller states for a model, or the reach of its own surface.
 * A level whose model has neither takes its base model's. Without that the size
 * is unknown: it is told and counts as zero, the extent of the places alone.
 */
export function compiledPopulationRepresentation(
  props: IAutoMovieCompiledPopulationRepresentation.IProps,
  tell?: TellPopulation,
): IAutoMovieCompiledPopulationRepresentation.IResult {
  return preparePopulationRepresentation(props.models, props.projectionRadii)(
    props.model,
    props.tiers,
    tell,
  );
}
