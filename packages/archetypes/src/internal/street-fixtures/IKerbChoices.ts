import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";

/** The discrete choice a raised step is made by. */
export interface IKerbChoices {
  /** A road kerb or a free-standing step. */
  kind: AutoMovieArchetypeKerb.Kind;
}
