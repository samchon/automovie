import type { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";

/** The discrete choices a loose stone is made by. */
export interface IRockChoices {
  /** Its size class. */
  kind: AutoMovieArchetypeRock.Kind;

  /** Its drawn form. */
  form: AutoMovieArchetypeRock.Form;
}
