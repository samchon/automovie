import type { AutoMovieArchetypeMirror } from "../../architecture/interior/AutoMovieArchetypeMirror";

/** A drawn mirror size and the dimensions it fixes. */
export interface IMirrorSize {
  name: AutoMovieArchetypeMirror.Size | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeMirror.Dimension, number>>
  >;
}
