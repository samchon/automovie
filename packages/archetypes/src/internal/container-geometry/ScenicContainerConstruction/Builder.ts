import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { Dimension, Affordance } from "../createScenicContainer";

/**
 * A selected scenic support construction, with all dimensions in the saved
 * units.
 */
export type Builder<Id extends Affordance | "mount"> =
  AutoMovieArchetypeBuilder<Id, Dimension>;
