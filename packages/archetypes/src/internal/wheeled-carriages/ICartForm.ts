import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** Parts, connections, joints and sites a carrier's declaration is joined from. */
export interface ICartForm extends Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  "parts" | "connections" | "joints" | "sites" | "repeats"
> {}
