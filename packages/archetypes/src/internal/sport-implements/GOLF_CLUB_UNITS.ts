import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGolfClub } from "../../sport/equipment/AutoMovieArchetypeGolfClub";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const GOLF_CLUB_UNITS: Readonly<
  Record<
    AutoMovieArchetypeGolfClub.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  headWidth: "m",
  headDepth: "m",
  gripDiameter: "m",
  mass: "kg",
};
