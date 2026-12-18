import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";

/** The discrete choices a waste container is made by. */
export interface IBinChoices {
  /** A wheeled bin or a dumpster. */
  kind: AutoMovieArchetypeBin.Kind;

  /** One of the kind's models. */
  model?: AutoMovieArchetypeBin.Model;
}
