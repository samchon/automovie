import type { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";

/** The discrete choices a loose stone is made by. */
export interface IRockChoices {
  /** Its size class. */
  kind: AutoMovieArchetypeRock.Kind;

  /** Its drawn form. */
  form: AutoMovieArchetypeRock.Form;
}
