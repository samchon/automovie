import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IArchetypeDrawState } from "./IArchetypeDrawState";

/** Record a derived dimension and replace its previous band or catalogue provenance. */
export function recordDerivedArchetypeDimension<Dimension extends string>(
  state: IArchetypeDrawState<Dimension>,
  dimension: Dimension,
  value: number,
): number {
  const unit: AutoMovieArchetypeDrawSession.Unit = state.units[dimension];
  state.values[dimension] = value;
  state.given[dimension] = unit;
  delete state.bands[dimension];
  delete state.figures[dimension];
  return value;
}
