import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRacket } from "../../sport/equipment/AutoMovieArchetypeRacket";

/** Each racket dimension's unit. */
export const RACKET_UNITS: Readonly<
  Record<AutoMovieArchetypeRacket.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  headWidth: "m",
  headLength: "m",
  handleLength: "m",
  gripDiameter: "m",
  mass: "kg",
};
