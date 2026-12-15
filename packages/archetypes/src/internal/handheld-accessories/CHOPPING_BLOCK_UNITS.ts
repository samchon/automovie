import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeChoppingBlock } from "../../props/equipment/AutoMovieArchetypeChoppingBlock";

/** Units of each dimension. */
export const CHOPPING_BLOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeChoppingBlock.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  radius: "m",
  height: "m",
  mass: "kg",
};
