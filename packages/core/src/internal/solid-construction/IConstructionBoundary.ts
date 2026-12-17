import type {
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/**
 * A pre-draw boundary paired with the evaluators from its own realization.
 * The publication owns all point and face data and the list of authorities.
 * The evaluators themselves are borrowed, immutable world-millimetre maps.
 * Keep them and their captured inputs stable for the publication's lifetime.
 */
export interface IConstructionBoundary {
  readonly body: IAutoMovieSolidBody.IPublished;
  readonly surfaces: readonly IAutoMovieSolidSurface[];
}
