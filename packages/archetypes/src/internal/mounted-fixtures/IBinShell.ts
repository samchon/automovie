import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";

/** The parts of an open shell and how they are placed. */
export interface IBinShell {
  parts: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    AutoMovieArchetypeBin.Dimension
  >[];
  connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    AutoMovieArchetypeBin.Dimension
  >[];
}
