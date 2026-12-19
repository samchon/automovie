import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";

/** The discrete choices a handhold is made by. */
export interface IHandholdChoices {
  /** An upright pole or a hanging strap. */
  kind: AutoMovieArchetypeHandhold.Kind;

  /** A strap's catalogue model. */
  strap?: AutoMovieArchetypeHandhold.Strap;
}
