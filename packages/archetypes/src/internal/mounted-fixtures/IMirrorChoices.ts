import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";

/** The discrete choices a mirror is made by. */
export interface IMirrorChoices {
  /** A wall mirror or a standing one. */
  kind: AutoMovieArchetypeMirror.Kind;

  /** A wall mirror's standard size. */
  size?: AutoMovieArchetypeMirror.Size;
}
