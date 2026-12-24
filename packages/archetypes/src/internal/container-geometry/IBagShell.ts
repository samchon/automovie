import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShape,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import type { IBagFittings } from "./IBagFittings";

type Dimension = AutoMovieArchetypeBag.Dimension;

/** A closed bag's shell and what fills it. */
export interface IBagShell extends IBagFittings {
  /** The side of the seam that stays when the lid turns, along `Z`. */
  fast: 1 | -1;

  /** The clear room inside, as a shape and where it stands. */
  room: {
    shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShape, Dimension>;
    place: IAutoMovieModelDeclaration.INode<
      IAutoMovieModelConnection,
      Dimension
    >;
  };
}
