import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeLight } from "../../props/household/AutoMovieArchetypeLight";

/**
 * The model-space construction for the selected contact IDs.
 */
export type PracticalLightConstructionBuilder<Id extends AutoMovieArchetypeLight.Affordance> =
  AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeLight.Dimension>;
