import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";

/** One corner of a side view, forward and up. */
export type BinCorner = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  AutoMovieArchetypeBin.Dimension
>;
