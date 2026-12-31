import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "../model";

/**
 * An anchor in this occurrence's rest frame, with symbolic dimensions.
 *
 * A null part denotes the occurrence frame. A name addresses a local
 * child, and an explicit path addresses nested occurrences and copies.
 */
export interface IAutoMoviePartAnchor
  extends IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> {}
