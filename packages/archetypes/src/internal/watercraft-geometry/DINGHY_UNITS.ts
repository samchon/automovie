import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDinghy } from "../../vehicles/AutoMovieArchetypeDinghy";

/** Units of fixed reference dimensions. */
export const DINGHY_UNITS: Readonly<
  Record<AutoMovieArchetypeDinghy.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  beam: "m",
  mass: "kg",
};
