import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

/** The discrete choice a tent is made by. */
export interface ITentChoices {
  /** Which tent. */
  kind: AutoMovieArchetypeTent.Kind;
}
