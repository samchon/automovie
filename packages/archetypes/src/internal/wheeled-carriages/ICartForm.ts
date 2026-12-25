import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** Parts, fits, connections, joints, sites and relations a carrier's declaration is joined from. */
export interface ICartForm extends Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  "parts" | "fits" | "connections" | "joints" | "sites" | "repeats" | "relations"
> {}
