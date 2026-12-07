import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { GroomingPropDrawAffordance } from "./GroomingPropDrawAffordance";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

/** Builder and admitted dimensions derived from the same draw. */
export interface IGroomingPropDrawPrepareResult<
  Id extends GroomingPropDrawAffordance,
> {
  /** Empty geometry builder with the saved ID, material and draw provenance. */
  builder: AutoMovieArchetypeBuilder<Id, GroomingPropDrawDimension>;

  /**
   * Applicable values from the model and dimensions admitted for the selected
   * kind.
   */
  d: Partial<Record<GroomingPropDrawDimension, number>>;
}
