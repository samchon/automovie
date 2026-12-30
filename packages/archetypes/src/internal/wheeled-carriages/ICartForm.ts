import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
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
  /** Controls and contacts exchanged across the carrier's centre plane. */
  readonly pairs?: readonly (readonly [string, string])[];

  /** Coordinates that change sign in that reflection. */
  readonly opposed?: readonly string[];

  /** What ties those of its joints that go with another one. */
  readonly couplings?: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelCoupling, AutoMovieArchetypeCart.Dimension
  >[];
}
