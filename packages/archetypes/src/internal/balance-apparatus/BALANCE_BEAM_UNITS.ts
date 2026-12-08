import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBalanceBeam } from "../../gym/AutoMovieArchetypeBalanceBeam";

/** Metres for the balance beam's geometry and kilograms for the model's mass. */
export const BALANCE_BEAM_UNITS: Readonly<
  Record<
    AutoMovieArchetypeBalanceBeam.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  height: "m",
  width: "m",
  sectionWidth: "m",
  sectionDepth: "m",
  mass: "kg",
};
