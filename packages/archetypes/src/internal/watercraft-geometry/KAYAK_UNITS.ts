import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeKayak } from "../../vehicles/water/AutoMovieArchetypeKayak";

/** Units of the fixed hull, cockpit and mass figures. */
export const KAYAK_UNITS: Readonly<
  Record<AutoMovieArchetypeKayak.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  beam: "m",
  depth: "m",
  cockpitLength: "m",
  cockpitWidth: "m",
  mass: "kg",
};
