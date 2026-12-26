import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** Parts, fits, connections, joints, sites and relations a carrier's declaration is joined from. */
export interface ICartForm extends Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  "parts" | "fits" | "connections" | "joints" | "sites" | "repeats" | "relations"
> {
  /** High detail of parts whose length the compiler finds, which no table can dress. */
  readonly drawings?: () => readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelDrawing, AutoMovieArchetypeCart.Dimension
  >[];

  /** What ties those of its joints that go with another one. */
  readonly couplings?: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelCoupling, AutoMovieArchetypeCart.Dimension
  >[];
}
