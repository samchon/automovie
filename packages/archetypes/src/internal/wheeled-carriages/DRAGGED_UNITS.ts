import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDragged } from "../../vehicles/AutoMovieArchetypeDragged";

/** Each dimension's unit. */
export const DRAGGED_UNITS: Readonly<
  Record<
    AutoMovieArchetypeDragged.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  height: "m",
  handleHeight: "m",
  handleSpread: "m",
  mass: "kg",
};
