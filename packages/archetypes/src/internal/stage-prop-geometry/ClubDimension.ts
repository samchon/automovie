import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";

/** The dimensions of a baseball bat or a practice baton. */
export type ClubDimension =
  | AutoMovieArchetypeBaseballBat.Dimension
  | AutoMovieArchetypePracticeBaton.Dimension;
