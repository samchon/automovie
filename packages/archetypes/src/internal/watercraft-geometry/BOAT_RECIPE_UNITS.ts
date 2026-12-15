import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BOAT_RECIPE_UNITS: Readonly<
  Record<AutoMovieArchetypeBoat.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  beam: "m",
  depth: "m",
  draft: "m",
  endHeight: "m",
  seatHeight: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
};
